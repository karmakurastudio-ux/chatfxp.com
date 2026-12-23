import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Calendar,
  Camera,
  Check,
  Clock,
  Coffee,
  Disc3,
  Heart,
  ImagePlus,
  MapPin,
  Maximize2,
  MessageCircle,
  Music2,
  PartyPopper,
  Plane,
  Play,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Wine,
  X,
} from 'lucide-react';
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
import { LailaCitiesDirectory } from './LailaCitiesDirectory';
import { ResilientMedia, UserAvatar } from './PortalLogo';
import { GifPickerPopover, LazyGifQuickBar, RichContentRenderer } from './RichContentTools';

interface NightlifeSubsiteProps {
  posts: PortalPost[];
  commentsByPost: Record<string, PostComment[]>;
  currentUserUid: string | null;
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
  | 'galleries';

interface CuratedNightlifeSpot {
  id: string;
  section: 'parties' | 'dancebars' | 'cafes' | 'thailand';
  venueName: string;
  cityHe: string;
  countryHe: string;
  scheduleHe: string;
  musicVibeHe: string;
  titleHe: string;
  descriptionHe: string;
  imageUrl: string;
  baseGoing: number;
  vibeTrackUrl: string;
  vibeTrackLabel: string;
  dressHintHe: string;
}

const NIGHTLIFE_RSVP_KEY = 'chatfxp_nightlife_rsvp_v1';

const TONIGHT_NIGHTLIFE_PICKS: CuratedNightlifeSpot[] = [
  {
    id: 'spot-tlv-rooftop-gold',
    section: 'parties',
    venueName: 'גג אברהם · תל אביב',
    cityHe: 'תל אביב-יפו',
    countryHe: 'ישראל',
    scheduleHe: 'הלילה · 22:30 עד הבוקר',
    musicVibeHe: 'אפרו-האוס · מלודיק טכנו · מיינסטרים',
    titleHe: 'ליל שישי על הגג: שקיעה, קוקטיילים וסט פתוח מתחת לכוכבים',
    descriptionHe:
      'ליין הבית של הקהילה חוזר עם שני עמדות DJ, רחבה פתוחה לאוויר של הים ופינות ישיבה נוחות להכיר חברים חדשים בלי צפיפות.',
    imageUrl: GENERATED_ASSETS.nightlifeTlvClub,
    baseGoing: 184,
    vibeTrackUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    vibeTrackLabel: 'סט אפרו-האוס · גג תל אביב',
    dressHintHe: 'קליל וחגיגי · כניסה חופשית עד 23:30',
  },
  {
    id: 'spot-haifa-dancebar',
    section: 'dancebars',
    venueName: 'העיר התחתית · דאנסבר הנמל',
    cityHe: 'חיפה',
    countryHe: 'ישראל',
    scheduleHe: 'חמישי ושישי · 21:00',
    musicVibeHe: 'ישראלי מקפיץ · היפ-הופ · להיטי 2000',
    titleHe: 'דאנסבר הנמל: בר ארוך, ריקודים על השולחנות ווייב חיפאי אמיתי',
    descriptionHe:
      'המקום שבו כולם מכירים את כולם תוך עשר דקות. תפריט צ׳ייסרים מפתיע, דיג׳יי חי ומדרחוב מלא אנרגיה ממש בחוץ.',
    imageUrl: GENERATED_ASSETS.proudTelAviv,
    baseGoing: 132,
    vibeTrackUrl: 'https://www.youtube.com/watch?v=5qap5aO4i9A',
    vibeTrackLabel: 'מגה-מיקס דאנסבר חיפה',
    dressHintHe: 'אווירה משוחררת · מקומות ישיבה ורחבה',
  },
  {
    id: 'spot-jlm-cafe-wine',
    section: 'cafes',
    venueName: 'חצר היין והקפה · נחלאות',
    cityHe: 'ירושלים',
    countryHe: 'ישראל',
    scheduleHe: 'כל ערב · 19:30 – 01:30',
    musicVibeHe: 'אינדי עברי · ג׳אז רך · הופעות אקוסטיות',
    titleHe: 'ערב יין, אספרסו והופעה אקוסטית חיה בחצר האבן הירושלמית',
    descriptionHe:
      'לא תמיד צריך ווליום מטורף כדי ליהנות מיציאה בלתי נשכחת. חצר מוארת בגרילנדות, יין ישראלי מעולה ושיחות עמוקות עד השעות הקטנות.',
    imageUrl: GENERATED_ASSETS.marketApt,
    baseGoing: 96,
    vibeTrackUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO',
    vibeTrackLabel: 'אקוסטי רגוע · נחלאות ירושלים',
    dressHintHe: 'סוודר קל לערב הירושלמי · מושלם לדייט או חברים',
  },
  {
    id: 'spot-bangkok-rooftop',
    section: 'thailand',
    venueName: 'Skyline Rooftop · סוקומוויט',
    cityHe: 'בנגקוק',
    countryHe: 'תאילנד',
    scheduleHe: 'הלילה · 21:00 שעון בנגקוק',
    musicVibeHe: 'האוס טרופי · קוקטיילים בקומה 42',
    titleHe: 'מפגש ישראלים ומטיילים על הגג של בנגקוק עם נוף של 360 מעלות',
    descriptionHe:
      'אם נחתתם בבנגקוק או שאתם בדרך לאיים — זה המקום להתחיל בו את הערב. נוף פנורמי עוצר נשימה, חבר׳ה מעולים וטיפים חיים לשאר הטיול.',
    imageUrl: GENERATED_ASSETS.nightlifeBangkokRooftop,
    baseGoing: 147,
    vibeTrackUrl: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
    vibeTrackLabel: 'Tropical Rooftop · בנגקוק',
    dressHintHe: 'קז׳ואל אלגנטי · נוף עירוני פתוח',
  },
  {
    id: 'spot-kohphangan-fullmoon',
    section: 'thailand',
    venueName: 'חוף האד-רין · מסיבת ירח וג׳ונגל',
    cityHe: 'קופנגן',
    countryHe: 'תאילנד',
    scheduleHe: 'שבת · 22:00 עד הזריחה',
    musicVibeHe: 'טראנס מלודי · האוס חופים · אש על החול',
    titleHe: 'לילה טרופי על החול: פול-מון, מופעי אש ומוזיקה עד הזריחה',
    descriptionHe:
      'הלילה שכל מטייל מספר עליו שנים קדימה. רגליים יחפות בחול החם, קהל מכל העולם וחיבור ישראלי חם על קו המים.',
    imageUrl: GENERATED_ASSETS.nightlifeThailandFullmoon,
    baseGoing: 229,
    vibeTrackUrl: 'https://www.youtube.com/watch?v=DWcJFNfaw9c',
    vibeTrackLabel: 'לילה בקופנגן · Beach Sessions',
    dressHintHe: 'בגדי חוף זוהרים · כפכפים או יחפים',
  },
  {
    id: 'spot-eilat-beach-lounge',
    section: 'cafes',
    venueName: 'לאונג׳ השונית · קו המים',
    cityHe: 'אילת',
    countryHe: 'ישראל',
    scheduleHe: 'כל יום · 17:30 – 02:00',
    musicVibeHe: 'צ׳יל-אאוט · קפה קר · רגאיי ודיפ האוס',
    titleHe: 'קפה של שקיעה שהופך למסיבת חוף אינטימית מול הרי אדום',
    descriptionHe:
      'פופים על החול, שייקים טריים, קוקטיילים קרים ומוזיקה שמתעוררת לאט ברגע שהשמש נעלמת מעל המפרץ.',
    imageUrl: GENERATED_ASSETS.partnersThailandBeach,
    baseGoing: 118,
    vibeTrackUrl: 'https://www.youtube.com/watch?v=rUxyKA_-grg',
    vibeTrackLabel: 'שקיעה במפרץ אילת',
    dressHintHe: 'כפכפים וחיוך · כניסה חופשית',
  },
];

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
  searchQuery,
  onRequestAuth,
  onStartDirectChat,
  onOpenProfilePeek,
  onCreatePost,
  onDeletePost,
  onLikePost,
  onAddComment,
}: NightlifeSubsiteProps) {
  const [sectionFilter, setSectionFilter] = useState<NightlifeSectionFilter>('all');
  const [rsvpMap, setRsvpMap] = useState<Record<string, boolean>>(() => loadSavedRsvps());
  const [composerOpen, setComposerOpen] = useState(false);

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
  const [gifOpenForPost, setGifOpenForPost] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(NIGHTLIFE_RSVP_KEY, JSON.stringify(rsvpMap));
    } catch {
      // ignore storage quota
    }
  }, [rsvpMap]);

  const toggleRsvp = (spotId: string) => {
    setRsvpMap((prev) => ({ ...prev, [spotId]: !prev[spotId] }));
  };

  const playNightlifeVibe = (url: string, label: string) => {
    const parsed = parseZeroApiMediaUrl(url);
    if (parsed) {
      requestDockPlayback(parsed, label);
    }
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

  const filteredCuratedSpots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TONIGHT_NIGHTLIFE_PICKS.filter((spot) => {
      if (sectionFilter === 'parties' && spot.section !== 'parties') return false;
      if (sectionFilter === 'dancebars' && spot.section !== 'dancebars') return false;
      if (sectionFilter === 'cafes' && spot.section !== 'cafes') return false;
      if (sectionFilter === 'thailand' && spot.section !== 'thailand') return false;
      if (sectionFilter === 'cities' || sectionFilter === 'galleries') return false;
      if (q) {
        const hay = `${spot.titleHe} ${spot.venueName} ${spot.cityHe} ${spot.countryHe} ${spot.musicVibeHe} ${spot.descriptionHe}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [sectionFilter, searchQuery]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (sectionFilter === 'thailand' && !post.category.includes('תאילנד') && !post.body.includes('תאילנד')) {
        return false;
      }
      if (sectionFilter === 'cafes' && !`${post.title} ${post.body} ${post.category}`.includes('קפה') && !`${post.title} ${post.body} ${post.category}`.includes('בר')) {
        return false;
      }
      if (q) {
        const hay = `${post.title} ${post.body} ${post.city} ${post.category} ${post.authorName}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [posts, sectionFilter, searchQuery]);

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

  const handleSendReply = async (postId: string) => {
    if (!currentUserUid) {
      onRequestAuth();
      return;
    }
    const text = (replyDrafts[postId] || '').trim();
    if (!text) return;
    await onAddComment(postId, text, false);
    setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    setGifOpenForPost(null);
  };

  const totalGoingTonight = useMemo(
    () =>
      TONIGHT_NIGHTLIFE_PICKS.reduce(
        (sum, spot) => sum + spot.baseGoing + (rsvpMap[spot.id] ? 1 : 0),
        0,
      ),
    [rsvpMap],
  );

  const filterTabs: Array<{
    id: NightlifeSectionFilter;
    label: string;
    icon: typeof PartyPopper;
  }> = [
    { id: 'all', label: 'הלילה והסופ״ש', icon: Sparkles },
    { id: 'parties', label: 'מסיבות ומועדונים', icon: PartyPopper },
    { id: 'dancebars', label: 'דאנסבארים וגגות', icon: Disc3 },
    { id: 'cafes', label: 'ברים ובתי קפה', icon: Coffee },
    { id: 'thailand', label: 'תאילנד וחו״ל', icon: Plane },
    { id: 'cities', label: 'מדריך ערים', icon: MapPin },
    { id: 'galleries', label: 'גלריות הקהילה', icon: Camera },
  ];

  return (
    <div className="space-y-5 max-w-[1720px] mx-auto" dir="rtl">
      {/* Compact Mobile Hero (~64px) / Widescreen Hero on md+ */}
      <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden bg-gradient-to-l from-[#120b24] via-[#1c1030] to-[#0a231c] border border-fuchsia-400/25 shadow-xl">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(217,70,239,0.22),transparent_48%),radial-gradient(circle_at_15%_80%,rgba(226,179,91,0.24),transparent_45%)] pointer-events-none"
        />
        <div className="relative z-10 px-3.5 py-2.5 sm:p-4 flex items-center justify-between gap-2.5">
          <div className="space-y-0.5 min-w-0 flex-1">
            <div className="hidden md:flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-bold text-amber-300">
              <span className="inline-flex items-center gap-1.5">
                <PartyPopper className="w-3.5 h-3.5" />
                <span>חיי לילה · ישראל ותאילנד</span>
              </span>
              <span className="text-slate-300 font-semibold inline-flex items-center gap-1">
                <Users className="w-3 h-3 text-fuchsia-300" />
                {totalGoingTonight.toLocaleString('he-IL')} יוצאים השבוע
              </span>
              <span className="text-slate-300 font-semibold inline-flex items-center gap-1">
                <Wine className="w-3 h-3 text-amber-300" />
                {TONIGHT_NIGHTLIFE_PICKS.length} ליינים הלילה
              </span>
              <span className="text-slate-300 font-semibold inline-flex items-center gap-1">
                <Camera className="w-3 h-3 text-emerald-300" />
                {posts.length} גלריות
              </span>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <PartyPopper className="w-4 h-4 text-amber-300 shrink-0 md:hidden" />
              <h1 className="text-base sm:text-lg md:text-xl font-extrabold tracking-tight text-white truncate">
                חיי לילה · איפה יוצאים הלילה?
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                playNightlifeVibe(
                  'https://www.youtube.com/watch?v=jfKfPfyJRdk',
                  'סט חימום ללילה · תל אביב – בנגקוק',
                )
              }
              className="inline-flex items-center gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 rounded-xl bg-white/12 hover:bg-white/20 text-white border border-white/20 text-xs font-bold backdrop-blur-sm transition-colors whitespace-nowrap"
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
                setComposerOpen((prev) => !prev);
              }}
              className="hidden md:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-gradient-to-l from-fuchsia-500 via-rose-500 to-amber-500 hover:brightness-110 text-white text-xs font-extrabold shadow-lg shadow-fuchsia-900/30 transition-all whitespace-nowrap"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>{composerOpen ? 'סגור טופס' : 'שתף מסיבה / גלריה'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter Strip (Single horizontal scrollable strip on mobile) */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap py-0.5">
        {filterTabs.map((tab) => {
          const Icon = tab.icon;
          const active = sectionFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSectionFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                active
                  ? 'bg-gradient-to-l from-fuchsia-600 to-amber-500 text-white shadow-md shadow-fuchsia-500/20'
                  : 'bg-white/92 dark:bg-[#0d1e19]/92 text-slate-700 dark:text-slate-200 border border-[#e2e5dc] dark:border-[#1c352c] hover:border-fuchsia-400/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Share Party / Recommendation / Photo Gallery Composer */}
      {composerOpen && (
        <form
          onSubmit={(e) => void handleSubmitShare(e)}
          className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-fuchsia-200 dark:border-fuchsia-500/30 p-5 space-y-4 shadow-md"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <PartyPopper className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-400" />
                <span>שתף מסיבה, המלצה על בר או תמונות מהערב</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                בחר מקום מהרשימה או כתוב שם של מקום אהוב בארץ או בתאילנד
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
                    : 'bg-slate-100 dark:bg-[#132922] text-slate-600 dark:text-slate-300 hover:bg-slate-200'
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
                placeholder="למשל: גג אברהם, שוק מחנה יהודה, בנגקוק, קופנגן..."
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
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-[#132922] hover:bg-slate-200 dark:hover:bg-[#1c352c] text-slate-800 dark:text-slate-100 text-xs font-bold transition-colors"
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

      {/* Cities Directory View */}
      {sectionFilter === 'cities' ? (
        <LailaCitiesDirectory />
      ) : (
        <>
          {/* Tonight's Curated Parties, Dance-Bars, Cafes & Thailand Spots */}
          {filteredCuratedSpots.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>הליינים, הגגות ובתי הקפה החמים של השבוע</span>
                </h2>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  סמנו ״אני בא/ה״ כדי לשמור אצלכם
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
                {filteredCuratedSpots.map((spot) => {
                  const isGoing = Boolean(rsvpMap[spot.id]);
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
                      className="group rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] overflow-hidden shadow-sm hover:shadow-lg hover:border-fuchsia-400/50 transition-all flex flex-col"
                    >
                      <div className="relative h-52 overflow-hidden bg-slate-900">
                        <ResilientMedia
                          src={spot.imageUrl}
                          alt={spot.titleHe}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

                        <div className="absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md text-white text-[11px] font-bold">
                            <MapPin className="w-3 h-3 text-amber-300" />
                            {spot.cityHe}
                          </span>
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

                        <div className="absolute bottom-3 right-3 left-3">
                          <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                            <Clock className="w-3 h-3" />
                            <span>{spot.scheduleHe}</span>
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
                          <div className="text-[11px] font-semibold text-fuchsia-700 dark:text-fuchsia-300 flex items-center gap-1.5">
                            <Disc3 className="w-3.5 h-3.5 shrink-0" />
                            <span>{spot.musicVibeHe}</span>
                          </div>

                          {/* Attending Active Profiles Stack */}
                          {attendees.length > 0 && (
                            <div className="pt-2 flex items-center justify-between gap-2 bg-[#f6f8f4] dark:bg-[#132922] rounded-xl px-2.5 py-2 border border-[#e6ebe2] dark:border-[#1f3b31]">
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
                                      className="rounded-full ring-2 ring-white dark:ring-[#0d1e19] hover:scale-110 hover:z-10 transition-transform"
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
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                אונליין
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="pt-3 border-t border-slate-100 dark:border-[#1c352c] flex items-center justify-between gap-2">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 min-w-0">
                            <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                              <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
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

          {/* Community Nightlife Galleries & Member Recommendations */}
          <section className="space-y-3 pt-2">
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

            {filteredPosts.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-8 text-center space-y-2">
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
                      className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] overflow-hidden shadow-sm flex flex-col"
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

                        <div className="pt-2.5 border-t border-slate-100 dark:border-[#1c352c] space-y-2.5">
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
                                  className="rounded-xl bg-slate-50 dark:bg-[#132922] px-3 py-2 text-xs"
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
        </>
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
