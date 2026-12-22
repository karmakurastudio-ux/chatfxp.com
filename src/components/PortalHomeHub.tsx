import { useMemo, useState } from 'react';
import {
  ArrowUpLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  CloudSun,
  Compass,
  Feather,
  Film,
  Flame,
  Gamepad2,
  Gift,
  Globe,
  Headphones,
  Heart,
  HelpCircle,
  Image as ImageIcon,
  LayoutGrid,
  MessageCircle,
  MessageSquare,
  Moon,
  Music2,
  Newspaper,
  Plane,
  Plus,
  Radar,
  Rocket,
  Share2,
  Smile,
  Sparkles,
  Store,
  ThumbsUp,
  TrendingUp,
  Users,
  Video,
} from 'lucide-react';
import type { PersonalSpaceData } from '../data/ageAndPersonalSpace';
import type { UserBelongingProfile } from '../data/siteManifest';
import type { PortalNotification } from '../hooks/useFollowNotifications';
import {
  GLOBAL_TRAVEL_ZONES,
  getGlobalTravelZone,
  type GlobalTravelZoneId,
} from '../config/interestsAndTravel';
import { SUBSITES, type PortalPost, type PublicProfile, type SubsiteId } from '../types/portal';
import { formatHebrewTimeAgo } from '../utils/formatters';
import { UserAvatar } from './PortalLogo';
import { HUB_CASCADE_GROUPS, type HubSubItemAction } from './PortalHubsDrawer';
import { LiveStoriesStrip } from './LiveStoriesStrip';

import stageBannerImg from '../assets/images/banner_stage_literature_1797438177504.jpg';
import datingBannerImg from '../assets/images/banner_dating_connections_1797438179230.jpg';
import askBannerImg from '../assets/images/banner_ask_community_1797438180664.jpg';
import radarBannerImg from '../assets/images/banner_radar_geeks_1797438177777.jpg';
import forumsBannerImg from '../assets/images/feat_community_forums_1797249775510.jpg';
import nightlifeBannerImg from '../assets/images/feat_music_nightlife_1797249788629.jpg';
import partnersBannerImg from '../assets/images/feat_travel_partners_1797249775437.jpg';
import marketplaceBannerImg from '../assets/images/feat_marketplace_deals_1797249776563.jpg';
import memeBannerImg from '../assets/images/feat_memes_comedy_1797249774593.jpg';
import techBannerImg from '../assets/images/feat_hardware_tech_1797249776648.jpg';
import proudBannerImg from '../assets/images/proud_telaviv_pride_1797079826167.jpg';
import thailandHeroImg from '../assets/images/thailand_portal_hero_1797340556172.jpg';

interface PortalHomeHubProps {
  profile: PublicProfile | null;
  isSignedIn: boolean;
  detectedCity: string;
  travelZoneId?: GlobalTravelZoneId;
  onSelectTravelZone?: (zoneId: GlobalTravelZoneId) => void;
  onLaunchTravelGroup?: (zoneId: GlobalTravelZoneId, groupName: string) => void;
  personalSpace: PersonalSpaceData;
  userBelonging: UserBelongingProfile | null;
  streakDays: number;
  karmaPoints: number;
  myOwnPostsCount: number;
  unreadNotifications: PortalNotification[];
  unreadBySubsite: Partial<Record<SubsiteId, number>>;
  recentPosts: PortalPost[];
  communityMembers?: PublicProfile[];
  likedPostIds?: Set<string>;
  isMediaPlaying?: boolean;
  mediaPlaybackTitle?: string;
  onSelectSubsite: (subsite: SubsiteId) => void;
  onSelectSubItem?: (action: HubSubItemAction) => void;
  onToggleHobby: (hobbyId: string) => void;
  onOpenPersonalSpace: (tab?: 'avatar' | 'music' | 'videos' | 'hobbies') => void;
  onOpenNewPost: () => void;
  onOpenQuickPost?: (mode: 'default' | 'photo' | 'video' | 'meme' | 'music' | 'question') => void;
  onOpenMyPosts: () => void;
  onOpenQuickSetup: () => void;
  onOpenNotification: (notif: PortalNotification) => void;
  onOpenPost: (post: PortalPost) => void;
  onLikePost?: (postId: string) => void;
  onSharePost?: (post: PortalPost) => void;
  onStartDirectChat?: (uid: string, displayName: string, prompt?: string) => void;
  onOpenProfilePeek?: (profile: PublicProfile) => void;
  onStoryReactionXp?: (labelHe: string) => void;
  onOpenMusicDock?: () => void;
  onOpenReelsVideo?: () => void;
  onOpenGames?: () => void;
  onOpenElaboration?: (tab: 'calendar' | 'weather' | 'markets' | 'radar' | 'broker') => void;
  liveTrends?: Array<{
    id: string;
    tagHe: string;
    headlineHe: string;
    beamColor: 'red' | 'yellow' | 'blue' | 'emerald';
    sourceUrl?: string;
  }>;
  onOpenProfile?: () => void;
  onPlayMusic: (url: string, title: string) => void;
  onRequireLogin: () => void;
  onDismissToFeed: () => void;
  onOpenChat?: () => void;
  onJoinHeadsetLounge?: () => void;
  onJoinVideoCall?: () => void;
}

const BEST_OF_CURATED_INTERESTS: ReadonlyArray<{
  id: string;
  labelHe: string;
  subsites: SubsiteId[];
}> = [
  { id: 'all_best', labelHe: 'הכי טוב עכשיו', subsites: [] },
  { id: 'best_nightlife', labelHe: 'חיי לילה ומסיבות', subsites: ['nightlife', 'meme'] },
  { id: 'best_stage', labelHe: 'שירה וסיפורים', subsites: ['stage'] },
  { id: 'best_dating', labelHe: 'היכרויות וחברים', subsites: ['dating', 'proud', 'shlish'] },
  { id: 'best_travel', labelHe: 'תאילנד והעולם', subsites: ['partners', 'hevre', 'mekusharim'] },
  { id: 'best_tech', labelHe: 'טק, חלל ורכבים', subsites: ['sector51', 'news', 'forum'] },
  { id: 'best_ask', labelHe: 'שאלות ודילמות', subsites: ['ask', 'tips'] },
];

type HomeFeedViewId = 'open_feed' | 'groups' | 'hub_banners' | 'hot' | 'travel_nightlife' | 'tech_radar';

interface VisualHubBanner {
  id: SubsiteId;
  titleHe: string;
  taglineHe: string;
  actionHe: string;
  image: string;
  icon: typeof Feather;
}

const SUBSITE_FALLBACK_PHOTO: Partial<Record<SubsiteId, string>> = {
  stage: stageBannerImg,
  dating: datingBannerImg,
  ask: askBannerImg,
  sector51: radarBannerImg,
  forum: forumsBannerImg,
  nightlife: nightlifeBannerImg,
  partners: partnersBannerImg,
  marketplace: marketplaceBannerImg,
  meme: memeBannerImg,
  news: techBannerImg,
  proud: proudBannerImg,
  hevre: thailandHeroImg,
  tips: askBannerImg,
  jobs: techBannerImg,
  mekusharim: thailandHeroImg,
};

const VISUAL_HUB_BANNERS: readonly VisualHubBanner[] = [
  {
    id: 'stage',
    titleHe: 'במה · ספרות, שירה ויצירה',
    taglineHe: 'פרסם שירים וסיפורים, קרא במסך מלא וקבל משוב עמיתים אמיתי',
    actionHe: 'כניסה לבמה',
    image: stageBannerImg,
    icon: Feather,
  },
  {
    id: 'dating',
    titleHe: 'היכרויות וחברים · סוויפ והתאמות',
    taglineHe: 'זוגיות או חברות קלילה — סנן לפי מגדר, גיל ותחומי עניין והתחל להחליק',
    actionHe: 'התחל להכיר',
    image: datingBannerImg,
    icon: Heart,
  },
  {
    id: 'forum',
    titleHe: 'פורומים וקהילות ישראל',
    taglineHe: 'תיכון, צבא, מוטוריקה, הייטק ודיונים חמים עם צ׳אט לכל נושא',
    actionHe: 'לפורומים',
    image: forumsBannerImg,
    icon: MessageSquare,
  },
  {
    id: 'ask',
    titleHe: 'שאל · דילמות ועצות קהילה',
    taglineHe: 'שאל באנונימיות, פתח סקרים וקבל עצות אמיתיות לפי גיל וניסיון',
    actionHe: 'שאל עכשיו',
    image: askBannerImg,
    icon: HelpCircle,
  },
  {
    id: 'sector51',
    titleHe: 'רדאר טיסות, ספינות, חלל ו-EV',
    taglineHe: 'מעקב חי אחר מטוסים, אוניות, שיגורי טילים, רכב חשמלי וגיימינג',
    actionHe: 'פתח רדאר חי',
    image: radarBannerImg,
    icon: Rocket,
  },
  {
    id: 'nightlife',
    titleHe: 'חיי לילה, הופעות ומסיבות',
    taglineHe: 'גלריות ממועדוני ישראל ותאילנד, הופעות חיות ופלייליסטים',
    actionHe: 'לסצנת הלילה',
    image: nightlifeBannerImg,
    icon: Moon,
  },
  {
    id: 'partners',
    titleHe: 'שותפים לטיול בארץ ובעולם',
    taglineHe: 'מצא שותפים לתאילנד, אירופה, יפן, דרום אמריקה וטיולי סופ״ש',
    actionHe: 'מצא שותפים',
    image: partnersBannerImg,
    icon: Plane,
  },
  {
    id: 'marketplace',
    titleHe: 'לוחות, דירות ויד שנייה',
    taglineHe: 'מכירה והחלפה לפי אזור ומחיר עם הודעה ישירה למוכר',
    actionHe: 'ללוח המודעות',
    image: marketplaceBannerImg,
    icon: Store,
  },
  {
    id: 'meme',
    titleHe: 'מימים, הומור וסטנדאפ',
    taglineHe: 'צחוקים, קטעים ויראליים ודיונים קלילים לשבירת השגרה',
    actionHe: 'בוא לצחוק',
    image: memeBannerImg,
    icon: Smile,
  },
  {
    id: 'news',
    titleHe: 'חדשות, טק וביטחון',
    taglineHe: 'מבזקים חיים, סקירות גאדג׳טים, רכבים ודיוני אקטואליה',
    actionHe: 'למבזקים',
    image: techBannerImg,
    icon: Globe,
  },
  {
    id: 'proud',
    titleHe: 'קהילת הגאווה',
    taglineHe: 'מרחב פתוח ומכבד להיכרויות, אירועים, תרבות ותמיכה',
    actionHe: 'לקהילת הגאווה',
    image: proudBannerImg,
    icon: Users,
  },
  {
    id: 'hevre',
    titleHe: 'חבר׳ה · בוגרי תיכון, צבא ואקדמיה',
    taglineHe: 'מצא חברים ממחזורים ישנים, קבוצות בוגרים ומפגשים',
    actionHe: 'מצא חבר׳ה',
    image: thailandHeroImg,
    icon: Users,
  },
];

const EXTRA_RAIL_HUBS: ReadonlyArray<{ id: SubsiteId; labelHe: string }> = [
  { id: 'ask', labelHe: 'שאל · דילמות ועצות' },
  { id: 'tips', labelHe: 'סטיפס · טיפים ופרחים' },
  { id: 'partners', labelHe: 'שותפים לטיול' },
  { id: 'marketplace', labelHe: 'לוחות ויד שנייה' },
  { id: 'jobs', labelHe: 'עבודה ודרושים' },
  { id: 'meme', labelHe: 'מימים וסטנדאפ' },
  { id: 'hevre', labelHe: 'חבר׳ה · בוגרים' },
  { id: 'mekusharim', labelHe: 'מקושרים · דילים' },
  { id: 'schoolsux', labelHe: 'בגרות ואקדמיה' },
  { id: 'girls', labelHe: 'בנות בלבד' },
  { id: 'proud', labelHe: 'קהילת הגאווה' },
  { id: 'shlish', labelHe: 'שליש · מסורתי' },
  { id: 'babylee', labelHe: 'בייבילי · הורות' },
];

const RAIL_SHORTCUTS: ReadonlyArray<{
  id: string;
  labelHe: string;
  subsite: SubsiteId;
  zoneId?: GlobalTravelZoneId;
  image: string;
}> = [
  {
    id: 'sc-thailand',
    labelHe: 'ישראלים בתאילנד ובאסיה',
    subsite: 'partners',
    zoneId: 'thailand',
    image: thailandHeroImg,
  },
  {
    id: 'sc-tech',
    labelHe: 'הייטק, AI, חלל ורכב חשמלי',
    subsite: 'sector51',
    image: techBannerImg,
  },
  {
    id: 'sc-comedy',
    labelHe: 'סטנדאפ, פודקאסטים והומור',
    subsite: 'meme',
    image: memeBannerImg,
  },
  {
    id: 'sc-nightlife',
    labelHe: 'מסיבות, ברים והופעות חיות',
    subsite: 'nightlife',
    image: nightlifeBannerImg,
  },
  {
    id: 'sc-travel',
    labelHe: 'טיפים לטיולים ופינות נסתרות',
    subsite: 'partners',
    zoneId: 'europe',
    image: partnersBannerImg,
  },
];

const FEED_VIEW_TABS: ReadonlyArray<{ id: HomeFeedViewId; labelHe: string }> = [
  { id: 'open_feed', labelHe: 'פיד פתוח' },
  { id: 'groups', labelHe: 'קבוצות' },
  { id: 'hub_banners', labelHe: 'כל המתחמים' },
  { id: 'hot', labelHe: 'חם עכשיו' },
  { id: 'travel_nightlife', labelHe: 'בילויים וחו״ל' },
  { id: 'tech_radar', labelHe: 'רדאר וטק' },
];

const JOINED_GROUPS_STORAGE_KEY = 'chatfxp-joined-groups-v1';

interface PortalCommunityGroup {
  id: string;
  titleHe: string;
  categoryHe: string;
  membersLabel: string;
  postsPerDay: number;
  descHe: string;
  latestTopicHe: string;
  latestAuthorHe: string;
  targetSubsite: SubsiteId;
  zoneId?: GlobalTravelZoneId;
  image: string;
}

const COMMUNITY_GROUPS: readonly PortalCommunityGroup[] = [
  {
    id: 'grp-ai-hitech',
    titleHe: 'הייטק, AI, חלל וסטארטאפים בישראל',
    categoryHe: 'טכנולוגיה והייטק',
    membersLabel: '194 אלף חברים',
    postsPerDay: 140,
    descHe: 'הדיונים החמים ביותר על כלי AI, שיגורי חלל, רכבים חשמליים, משכורות וטיפים לראיונות עבודה.',
    latestTopicHe: 'איזה כלי AI באמת חסך לכם הכי הרבה זמן השבוע?',
    latestAuthorHe: 'עמית ברקאי',
    targetSubsite: 'sector51',
    image: techBannerImg,
  },
  {
    id: 'grp-standup-comedy',
    titleHe: 'סטנדאפ, פודקאסטים והומור ישראלי',
    categoryHe: 'בידור והומור',
    membersLabel: '112 אלף חברים',
    postsPerDay: 95,
    descHe: 'קטעי סטנדאפ קורעים בעברית, פודקאסטים מצחיקים לנסיעה, המלצות להופעות חיות וממים יומיים.',
    latestTopicHe: 'המלצה על פודקאסט מצחיק בעברית לפקקים של איילון?',
    latestAuthorHe: 'תום רוסו',
    targetSubsite: 'meme',
    image: memeBannerImg,
  },
  {
    id: 'grp-thailand-asia',
    titleHe: 'ישראלים בתאילנד, יפן ופינות נסתרות',
    categoryHe: 'טיולים ותרבות',
    membersLabel: '148 אלף חברים',
    postsPerDay: 85,
    descHe: 'מסלולים מקומיים בבנגקוק, קוסמוי וקיוטו, חופים שקטים, בתי תה וטיפים אמיתיים ממטיילים ישראלים.',
    latestTopicHe: 'איפה הכי שווה לישון בקופנגן ובבנגקוק בחודש הקרוב?',
    latestAuthorHe: 'גילן קאמל',
    targetSubsite: 'partners',
    zoneId: 'thailand',
    image: thailandHeroImg,
  },
  {
    id: 'grp-stage-writers',
    titleHe: 'במה חדשה · כותבים, משוררים וסיפורים',
    categoryHe: 'ספרות ושירה',
    membersLabel: '64 אלף חברים',
    postsPerDay: 52,
    descHe: 'קהילת יצירה עברית פתוחה לשירים, סיפורים קצרים, רומנים בהמשכים וביקורת בונה בין יוצרים.',
    latestTopicHe: 'אתגר כתיבה לסופ״ש: סיפור שלם ב-200 מילים על לילה בתל אביב',
    latestAuthorHe: 'מאיה חן',
    targetSubsite: 'stage',
    image: stageBannerImg,
  },
  {
    id: 'grp-nightlife-music',
    titleHe: 'חיי לילה, ברים, מסיבות ומגה-מיקס',
    categoryHe: 'בילויים ומוזיקה',
    membersLabel: '89 אלף חברים',
    postsPerDay: 74,
    descHe: 'דאנסבארים, מסיבות גג, הופעות חיות בארץ ובחו״ל, פלייליסטים של DJs והתארגנויות יציאה.',
    latestTopicHe: 'ליינאפ מסיבות סופ״ש בתל אביב ובצפון — איפה כולם?',
    latestAuthorHe: 'דניאל מזרחי',
    targetSubsite: 'nightlife',
    image: nightlifeBannerImg,
  },
  {
    id: 'grp-dating-friends',
    titleHe: 'היכרויות, חברים חדשים ושותפים לתחביבים',
    categoryHe: 'היכרויות וחברה',
    membersLabel: '126 אלף חברים',
    postsPerDay: 118,
    descHe: 'קשר רציני, דייטים קלילים או חברות ושיחה ללא רומנטיקה — הכל בשליטה וסינון אישי מלא.',
    latestTopicHe: 'מפגש קפה ושיחה פתוח לצעירים וסטודנטים בשישי בבוקר',
    latestAuthorHe: 'נועה לוי',
    targetSubsite: 'dating',
    image: datingBannerImg,
  },
];

function loadJoinedGroups(): string[] {
  if (typeof window === 'undefined') return ['grp-ai-hitech', 'grp-thailand-asia', 'grp-nightlife-music'];
  try {
    const raw = window.localStorage.getItem(JOINED_GROUPS_STORAGE_KEY);
    if (!raw) return ['grp-ai-hitech', 'grp-thailand-asia', 'grp-nightlife-music'];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return ['grp-ai-hitech', 'grp-thailand-asia'];
  }
}

/**
 * Open-Style 3-Column Hebrew RTL Social Portal (Inspired by clean Facebook-style open canvas)
 * Merged seamlessly with Tropical Emerald & Warm Gold polish:
 * - Right Rail: Borderless profile, cascading hub navigation with sub-categories, Megamix link & Global Shortcuts
 * - Center Stream: Vertical Stories strip, Quick Composer card, Open Social Feed & 1-click Full Hubs Gallery
 * - Left Rail: Featured Spotlight, Global Travel Passport & Click-to-Chat Online Community Contacts
 */
export function PortalHomeHub({
  profile,
  isSignedIn,
  detectedCity,
  travelZoneId = 'israel',
  onSelectTravelZone,
  onLaunchTravelGroup,
  recentPosts,
  unreadBySubsite,
  communityMembers = [],
  likedPostIds,
  isMediaPlaying = false,
  mediaPlaybackTitle = '',
  onSelectSubsite,
  onSelectSubItem,
  onOpenNewPost,
  onOpenQuickPost,
  onOpenPost,
  onLikePost,
  onSharePost,
  onStartDirectChat,
  onOpenProfilePeek,
  onStoryReactionXp,
  onOpenMusicDock,
  onOpenReelsVideo,
  onOpenGames,
  onOpenElaboration,
  liveTrends = [],
  onOpenProfile,
  onRequireLogin,
  onOpenChat,
  onJoinVideoCall,
}: PortalHomeHubProps) {
  const [feedView, setFeedView] = useState<HomeFeedViewId>('open_feed');
  const [selectedBestOfId, setSelectedBestOfId] = useState<string>('all_best');
  const [expandedRailGroupId, setExpandedRailGroupId] = useState<string | null>(null);
  const [showMoreRailHubs, setShowMoreRailHubs] = useState(false);
  const [joinedGroupIds, setJoinedGroupIds] = useState<string[]>(loadJoinedGroups);

  const toggleJoinGroup = (groupId: string) => {
    setJoinedGroupIds((prev) => {
      const next = prev.includes(groupId)
        ? prev.filter((id) => id !== groupId)
        : [...prev, groupId];
      try {
        window.localStorage.setItem(JOINED_GROUPS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const activeZone = getGlobalTravelZone(travelZoneId);

  const feedPosts = useMemo(() => {
    let base = [...recentPosts];
    const bestOfSpec = BEST_OF_CURATED_INTERESTS.find((b) => b.id === selectedBestOfId);
    if (bestOfSpec && bestOfSpec.subsites.length > 0) {
      const matched = base.filter((p) => bestOfSpec.subsites.includes(p.subsite));
      if (matched.length > 0) {
        base = matched.sort(
          (a, b) => b.likesCount + b.commentsCount * 2 - (a.likesCount + a.commentsCount * 2),
        );
      }
    }

    if (feedView === 'hot') {
      return [...base].sort(
        (a, b) => b.likesCount + b.commentsCount * 2 - (a.likesCount + a.commentsCount * 2),
      );
    }
    if (feedView === 'travel_nightlife') {
      const filtered = base.filter((p) =>
        ['nightlife', 'partners', 'hevre', 'mekusharim', 'dating'].includes(p.subsite),
      );
      return filtered.length > 0 ? filtered : base;
    }
    if (feedView === 'tech_radar') {
      const filtered = base.filter((p) =>
        ['sector51', 'news', 'forum', 'jobs'].includes(p.subsite),
      );
      return filtered.length > 0 ? filtered : base;
    }
    return base;
  }, [recentPosts, feedView, selectedBestOfId]);

  const onlineContacts = useMemo(() => {
    return communityMembers
      .filter((m) => m.uid !== profile?.uid)
      .slice(0, 10);
  }, [communityMembers, profile?.uid]);

  return (
    <div dir="rtl" className="w-full pb-12">
      <div className="flex items-start gap-5 xl:gap-7 2xl:gap-8">
        {/* ── RIGHT STICKY OPEN RAIL (RTL Start · Profile, Cascading Hubs & Shortcuts) ── */}
        <aside
          aria-label="ניווט ראשי וקיצורים"
          className="hidden lg:flex flex-col w-[248px] xl:w-[276px] 2xl:w-[300px] shrink-0 sticky top-[62px] max-h-[calc(100dvh-112px)] overflow-y-auto no-scrollbar pb-6 space-y-1"
        >
          {/* User Profile Entry */}
          <button
            type="button"
            onClick={() => {
              if (isSignedIn && onOpenProfile) onOpenProfile();
              else onRequireLogin();
            }}
            className="w-full px-2.5 py-2 rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center gap-2.5 text-right transition-colors"
          >
            <UserAvatar
              src={profile?.avatarUrl || ''}
              name={profile?.displayName || 'אורח בפורטל'}
              size="sm"
            />
            <div className="min-w-0">
              <div className="text-[13px] font-bold text-slate-950 dark:text-white truncate">
                {profile?.displayName || 'התחבר לפורטל'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {isSignedIn ? detectedCity : 'כניסה מהירה ב-Google או מייל'}
              </div>
            </div>
          </button>

          {/* News & Live Feed */}
          <button
            type="button"
            onClick={() => onSelectSubsite('news')}
            className="w-full px-2.5 py-2 rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center justify-between gap-2 text-right transition-colors"
          >
            <span className="inline-flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-emerald-100/80 dark:bg-emerald-950/60 text-[#0f5e43] dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Newspaper className="w-4 h-4" />
              </span>
              <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                חדשות ומבזקים
              </span>
            </span>
          </button>

          {/* Reels, Podcasts & YouTube Video Hub */}
          <button
            type="button"
            onClick={() => onOpenReelsVideo?.()}
            className="w-full px-2.5 py-2 rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center justify-between gap-2 text-right transition-colors"
          >
            <span className="inline-flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-rose-100/80 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Film className="w-4 h-4" />
              </span>
              <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                רילס, סטנדאפ ומוזיקה
              </span>
            </span>
          </button>

          {/* Games & Daily Challenges Hub */}
          {onOpenGames && (
            <button
              type="button"
              onClick={onOpenGames}
              className="w-full px-2.5 py-2 rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center justify-between gap-2 text-right transition-colors"
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-amber-100/80 dark:bg-amber-950/40 text-amber-700 dark:text-[#e2b35b] flex items-center justify-center shrink-0">
                  <Gamepad2 className="w-4 h-4" />
                </span>
                <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                  משחקים, טריוויה ואתגרים
                </span>
              </span>
            </button>
          )}

          {/* Cascading Hub Groups (Forums, Dating Goals, Stage Poetry/Novels, Nightlife Venues, Radar, etc.) */}
          {HUB_CASCADE_GROUPS.slice(0, 6).map((group) => {
            const Icon = group.icon;
            const isExpanded = expandedRailGroupId === group.id;
            const unread = unreadBySubsite[group.hubId] || 0;
            return (
              <div key={group.id} className="space-y-0.5">
                <div className="flex items-center rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] transition-colors">
                  <button
                    type="button"
                    onClick={() => onSelectSubsite(group.hubId)}
                    className="flex-1 min-w-0 px-2.5 py-2 flex items-center gap-2.5 text-right"
                  >
                    <span className="w-8 h-8 rounded-xl bg-[#eff3ee] dark:bg-[#132922] text-[#0f5e43] dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {group.labelHe}
                    </span>
                    {unread > 0 && (
                      <span className="mr-auto font-mono tabular-nums text-[10px] font-bold bg-rose-600 text-white px-1.5 py-0.5 rounded-full shrink-0">
                        {unread}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedRailGroupId((prev) => (prev === group.id ? null : group.id))}
                    aria-label={`הצג תתי-נושאים של ${group.labelHe}`}
                    aria-expanded={isExpanded}
                    className="w-8 h-8 ml-1 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#0f5e43] dark:hover:text-emerald-400 shrink-0"
                  >
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {isExpanded && (
                  <div className="pr-10 pl-2 pb-1 space-y-0.5">
                    {group.subItems.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => {
                          if (onSelectSubItem) onSelectSubItem(sub);
                          else onSelectSubsite(sub.targetSubsite);
                        }}
                        className="w-full py-1.5 px-2.5 rounded-lg text-right text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-[#132922] hover:text-[#0f5e43] dark:hover:text-emerald-400 flex items-center justify-between gap-1.5 transition-colors"
                      >
                        <span className="truncate">{sub.labelHe}</span>
                        <ChevronLeft className="w-3 h-3 opacity-50 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Megamix Music Shortcut */}
          <button
            type="button"
            onClick={() => onOpenMusicDock?.()}
            className="w-full px-2.5 py-2 rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center justify-between gap-2 text-right transition-colors"
          >
            <span className="inline-flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-amber-100/80 dark:bg-amber-950/40 text-[#b07d24] dark:text-[#e2b35b] flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                  מוזיקה ומגה-מיקס
                </div>
                {isMediaPlaying && mediaPlaybackTitle && (
                  <div className="text-[10px] text-[#0f5e43] dark:text-emerald-400 truncate">
                    {mediaPlaybackTitle}
                  </div>
                )}
              </div>
            </span>
            {isMediaPlaying && (
              <span className="audio-eq-bars shrink-0" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            )}
          </button>

          {/* Show More / Less Hubs */}
          <button
            type="button"
            onClick={() => setShowMoreRailHubs((v) => !v)}
            className="w-full px-2.5 py-2 rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center gap-2.5 text-right transition-colors"
          >
            <span className="w-8 h-8 rounded-xl bg-[#e6ebe4] dark:bg-[#142b23] text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
              {showMoreRailHubs ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </span>
            <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">
              {showMoreRailHubs ? 'הצג פחות' : 'הצג עוד מתחמים'}
            </span>
          </button>

          {showMoreRailHubs && (
            <div className="pr-3 pt-0.5 pb-1 grid grid-cols-1 gap-0.5">
              {EXTRA_RAIL_HUBS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSubsite(item.id)}
                  className="w-full px-2.5 py-1.5 rounded-lg text-right text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-[#eaece4] dark:hover:bg-[#11241e] hover:text-[#0f5e43] dark:hover:text-emerald-400 transition-colors"
                >
                  {item.labelHe}
                </button>
              ))}
            </div>
          )}

          {/* Hairline Divider + Your Shortcuts (Global Travel & Communities) */}
          <div className="my-2 border-t border-[#e2e5dc] dark:border-[#1c352c]" />
          <div className="px-2.5 pt-1 pb-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
            הקיצורים שלך · ישראל והעולם
          </div>

          <div className="space-y-1">
            {RAIL_SHORTCUTS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  if (sc.zoneId && onLaunchTravelGroup) {
                    onLaunchTravelGroup(sc.zoneId, sc.labelHe);
                  } else {
                    onSelectSubsite(sc.subsite);
                  }
                }}
                className="w-full px-2.5 py-1.5 rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center gap-2.5 text-right transition-colors"
              >
                <img
                  src={sc.image}
                  alt={sc.labelHe}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-lg object-cover shrink-0 border border-[#e2e5dc] dark:border-[#1c352c]"
                />
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                  {sc.labelHe}
                </span>
              </button>
            ))}
          </div>
        </aside>

        {/* ── CENTER OPEN SOCIAL CANVAS (Stories + Composer + Curated Interests + Open Feed) ── */}
        <section
          aria-label="פיד הפורטל הפתוח"
          className="flex-1 min-w-0 max-w-[780px] xl:max-w-[860px] 2xl:max-w-[960px] mx-auto space-y-4"
        >
          {/* 1. Live Interactive Community Stories Ring & Full Viewer */}
          <LiveStoriesStrip
            currentUserProfile={profile}
            onOpenProfilePeek={(p) => {
              if (onOpenProfilePeek) onOpenProfilePeek(p);
              else onStartDirectChat?.(p.uid, p.displayName);
            }}
            onStartDirectChat={(uid, name, prompt) => {
              if (onStartDirectChat) onStartDirectChat(uid, name, prompt);
              else onOpenChat?.();
            }}
            onStoryReactionXp={onStoryReactionXp}
          />

          {/* 2. Clean Open Status Composer Card ("על מה את/ה חושב/ת?") */}
          <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] shadow-xs p-3.5 space-y-3">
            <div className="flex items-center gap-2.5">
              <UserAvatar
                src={profile?.avatarUrl || ''}
                name={profile?.displayName || 'אורח'}
                size="sm"
              />
              <button
                type="button"
                onClick={onOpenNewPost}
                className="flex-1 h-10 px-4 rounded-full bg-[#f2f4ef] dark:bg-[#132922] hover:bg-[#e8ede6] dark:hover:bg-[#18332a] text-right text-xs sm:text-sm text-slate-600 dark:text-slate-300 transition-colors truncate"
              >
                על מה את/ה חושב/ת{profile?.displayName ? `, ${profile.displayName}` : ''}?
              </button>
            </div>

            <div className="pt-2 border-t border-[#ecefe8] dark:border-[#193028] grid grid-cols-5 gap-1">
              <button
                type="button"
                onClick={() => (onOpenQuickPost ? onOpenQuickPost('photo') : onOpenNewPost())}
                className="h-9 rounded-xl hover:bg-[#f2f4ef] dark:hover:bg-[#132922] flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
              >
                <ImageIcon className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
                <span className="hidden xs:inline sm:inline">תמונה</span>
              </button>

              <button
                type="button"
                onClick={() => (onOpenQuickPost ? onOpenQuickPost('video') : onOpenNewPost())}
                className="h-9 rounded-xl hover:bg-[#f2f4ef] dark:hover:bg-[#132922] flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
              >
                <Video className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                <span className="hidden xs:inline sm:inline">וידאו</span>
              </button>

              <button
                type="button"
                onClick={() => (onOpenQuickPost ? onOpenQuickPost('meme') : onOpenNewPost())}
                className="h-9 rounded-xl hover:bg-[#f2f4ef] dark:hover:bg-[#132922] flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
              >
                <Smile className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="hidden xs:inline sm:inline">מם</span>
              </button>

              <button
                type="button"
                onClick={() => (onOpenQuickPost ? onOpenQuickPost('music') : onOpenMusicDock?.())}
                className="h-9 rounded-xl hover:bg-[#f2f4ef] dark:hover:bg-[#132922] flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
              >
                <Music2 className="w-4 h-4 text-[#c79236] dark:text-[#e2b35b] shrink-0" />
                <span className="hidden xs:inline sm:inline">מוזיקה</span>
              </button>

              <button
                type="button"
                onClick={() => (onOpenQuickPost ? onOpenQuickPost('question') : onOpenNewPost())}
                className="h-9 rounded-xl hover:bg-[#f2f4ef] dark:hover:bg-[#132922] flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
              >
                <HelpCircle className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <span className="hidden xs:inline sm:inline">שאלה</span>
              </button>
            </div>
          </div>

          {/* 2B. Curated "Best Of..." Interests Strip + Live Expandable Tools */}
          <div className="rounded-2xl bg-white/90 dark:bg-[#0d1e19]/90 border border-[#e2e5dc] dark:border-[#1c352c] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
                <Sparkles className="w-3.5 h-3.5 text-[#c79236]" />
                <span>תחומי עניין נבחרים · הכי טוב בקהילה</span>
              </div>

              {onOpenElaboration && (
                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => onOpenElaboration('calendar')}
                    className="h-7 px-2 rounded-lg bg-[#f3f6f1] dark:bg-[#132922] hover:border-[#0f5e43] border border-transparent text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 transition-colors"
                  >
                    <Calendar className="w-3 h-3 text-[#0f5e43] dark:text-emerald-400" />
                    <span>לוח שנה</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenElaboration('weather')}
                    className="h-7 px-2 rounded-lg bg-[#f3f6f1] dark:bg-[#132922] hover:border-[#0f5e43] border border-transparent text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 transition-colors"
                  >
                    <CloudSun className="w-3 h-3 text-amber-500" />
                    <span>תחזית</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenElaboration('markets')}
                    className="h-7 px-2 rounded-lg bg-[#f3f6f1] dark:bg-[#132922] hover:border-[#0f5e43] border border-transparent text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 transition-colors"
                  >
                    <TrendingUp className="w-3 h-3 text-sky-600 dark:text-sky-400" />
                    <span>שווקים</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenElaboration('radar')}
                    className="h-7 px-2 rounded-lg bg-[#f3f6f1] dark:bg-[#132922] hover:border-[#0f5e43] border border-transparent text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 transition-colors"
                  >
                    <Radar className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                    <span>מכ״מים ו-SpaceX</span>
                  </button>
                  {onOpenGames && (
                    <button
                      type="button"
                      onClick={onOpenGames}
                      className="h-7 px-2.5 rounded-lg theme-gold-btn text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <Gamepad2 className="w-3 h-3" />
                      <span>משחקים</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {BEST_OF_CURATED_INTERESTS.map((item) => {
                const active = selectedBestOfId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedBestOfId(item.id);
                      if (feedView === 'hub_banners' || feedView === 'groups') {
                        setFeedView('open_feed');
                      }
                    }}
                    className={`h-7 px-2.5 rounded-xl text-[11px] font-bold transition-colors whitespace-nowrap ${
                      active
                        ? 'theme-accent-btn shadow-xs'
                        : 'bg-[#f4f6f1] dark:bg-[#122820] text-slate-700 dark:text-slate-200 hover:bg-[#e7ede4] dark:hover:bg-[#18352b]'
                    }`}
                  >
                    {item.labelHe}
                  </button>
                );
              })}
            </div>

            {liveTrends.length > 0 && (
              <div className="pt-2 border-t border-[#ecefe8] dark:border-[#193028] flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => onOpenElaboration?.('broker')}
                  className="text-[11px] font-extrabold text-[#0f5e43] dark:text-emerald-400 hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  <Flame className="w-3 h-3 text-rose-500" />
                  <span>חם עכשיו:</span>
                </button>
                {liveTrends.slice(0, 4).map((trend) => {
                  const dotTone =
                    trend.beamColor === 'red'
                      ? 'bg-red-500'
                      : trend.beamColor === 'yellow'
                        ? 'bg-amber-400'
                        : trend.beamColor === 'blue'
                          ? 'bg-sky-500'
                          : 'bg-emerald-500';
                  return (
                    <button
                      key={trend.id}
                      type="button"
                      onClick={() => onOpenElaboration?.('broker')}
                      title={trend.headlineHe}
                      className="h-6 px-2 rounded-lg bg-[#f6f8f4] dark:bg-[#11251e] border border-[#e2e5dc] dark:border-[#1c352c] hover:border-[#0f5e43] text-[11px] font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 max-w-[200px] truncate transition-colors"
                    >
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotTone}`} />
                      <span className="truncate">{trend.tagHe}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 3. Open Feed vs Full Hubs Segmented Switcher */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div
              role="tablist"
              aria-label="סינון פיד הפורטל"
              className="flex items-center gap-1 flex-wrap"
            >
              {FEED_VIEW_TABS.map((tab) => {
                const active = feedView === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFeedView(tab.id)}
                    className={`h-8 px-3 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                      active
                        ? 'theme-accent-btn font-bold shadow-xs'
                        : 'bg-white dark:bg-[#0d1e19] text-slate-600 dark:text-slate-300 border border-[#e2e5dc] dark:border-[#1c352c] hover:border-[#0f5e43]'
                    }`}
                  >
                    {tab.id === 'groups' && <Users className="w-3.5 h-3.5" />}
                    {tab.id === 'hub_banners' && <LayoutGrid className="w-3.5 h-3.5" />}
                    {tab.id === 'hot' && <Flame className="w-3.5 h-3.5" />}
                    <span>{tab.labelHe}</span>
                  </button>
                );
              })}
            </div>

            {!isSignedIn && (
              <button
                type="button"
                onClick={onRequireLogin}
                className="h-8 px-3 rounded-xl theme-gold-btn text-xs font-bold whitespace-nowrap shrink-0"
              >
                כניסה מהירה
              </button>
            )}
          </div>

          {/* 4.0 SPACIOUS 2-COLUMN GROUPS DIRECTORY (Screenshot 2 Layout with Emerald & Gold Polish) */}
          {feedView === 'groups' ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-950 dark:text-white">
                    קבוצות וקהילות ב-chatfxp
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    טיולים, הייטק, סטנדאפ, כתיבה, חיי לילה והיכרויות — הצטרף וקפוץ מיד לפיד הפעיל.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenNewPost}
                  className="h-9 px-3.5 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>דיון חדש</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {COMMUNITY_GROUPS.map((grp) => {
                  const isJoined = joinedGroupIds.includes(grp.id);
                  return (
                    <article
                      key={grp.id}
                      className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-4 shadow-xs flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start gap-3">
                          <img
                            src={grp.image}
                            alt={grp.titleHe}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[#e2e5dc] dark:border-[#1c352c]"
                          />
                          <div className="min-w-0">
                            <h3 className="font-display text-sm font-bold text-slate-950 dark:text-white leading-snug">
                              {grp.titleHe}
                            </h3>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                              <span>{grp.categoryHe}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{grp.membersLabel}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{grp.postsPerDay} פוסטים ביום</span>
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                          {grp.descHe}
                        </p>

                        {/* Latest Discussion Preview Strip */}
                        <div className="rounded-xl bg-[#f4f6f1] dark:bg-[#11251e] px-3 py-2 text-[11px] leading-snug text-slate-700 dark:text-slate-300">
                          <span className="font-bold text-[#0f5e43] dark:text-emerald-400">
                            דיון אחרון:{' '}
                          </span>
                          <span>{grp.latestTopicHe}</span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {' '}
                            — {grp.latestAuthorHe}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => toggleJoinGroup(grp.id)}
                          className={`flex-1 h-9 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                            isJoined
                              ? 'bg-[#eff3ee] dark:bg-[#132922] text-slate-800 dark:text-slate-100 hover:bg-[#e3eae1]'
                              : 'theme-accent-btn'
                          }`}
                        >
                          {isJoined && <Check className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />}
                          <span>{isJoined ? 'חבר/ה בקבוצה' : 'הצטרף לקבוצה'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (grp.zoneId && onLaunchTravelGroup) {
                              onLaunchTravelGroup(grp.zoneId, grp.titleHe);
                            } else {
                              onSelectSubsite(grp.targetSubsite);
                            }
                          }}
                          className="h-9 px-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-[#0f5e43] dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-xs font-bold whitespace-nowrap transition-colors"
                        >
                          צפה בפיד
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : feedView === 'hub_banners' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {VISUAL_HUB_BANNERS.map((banner) => {
                const Icon = banner.icon;
                const unread = unreadBySubsite[banner.id] || 0;
                return (
                  <button
                    key={banner.id}
                    type="button"
                    onClick={() => onSelectSubsite(banner.id)}
                    className="group relative rounded-2xl overflow-hidden text-right border border-[#e2e5dc] dark:border-[#1c352c] hover:border-[#0f5e43] dark:hover:border-emerald-400 bg-[#071310] shadow-xs hover:shadow-lg transition-all duration-200 aspect-[16/10] flex flex-col justify-end"
                  >
                    <img
                      src={banner.image}
                      alt={banner.titleHe}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#05100c]/95 via-[#071a14]/50 to-transparent" />
                    <div className="relative z-10 p-4 space-y-1.5 text-white">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#e2b35b] font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span>{banner.actionHe}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          {unread > 0 && (
                            <span className="font-mono tabular-nums text-[10px] bg-rose-600 text-white px-1.5 py-0.5 rounded-full">
                              {unread}
                            </span>
                          )}
                          <ArrowUpLeft className="w-4 h-4 text-white/80 group-hover:text-[#e2b35b]" />
                        </span>
                      </div>
                      <h2 className="font-display text-base font-extrabold leading-snug">
                        {banner.titleHe}
                      </h2>
                      <p className="text-xs text-emerald-50/85 line-clamp-2">{banner.taglineHe}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            /* 4B. RICH OPEN SOCIAL FEED STREAM (Facebook-Style Airy Cards with Tropical Emerald Polish) */
            <div className="space-y-4">
              {feedPosts.map((post, index) => {
                const hubCfg = SUBSITES.find((s) => s.id === post.subsite);
                const isLiked = likedPostIds?.has(post.id) ?? false;
                const displayPhoto =
                  post.imageUrl || (index < 6 ? SUBSITE_FALLBACK_PHOTO[post.subsite] : undefined);

                return (
                  <article
                    key={post.id}
                    className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] shadow-xs overflow-hidden"
                  >
                    {/* Post Author & Hub Header */}
                    <div className="px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UserAvatar
                          src={post.authorAvatar || ''}
                          name={post.authorName}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-xs sm:text-[13px] text-slate-900 dark:text-white leading-snug truncate">
                            <span className="font-bold">{post.authorName}</span>{' '}
                            <span className="text-slate-500 dark:text-slate-400">במתחם</span>{' '}
                            <button
                              type="button"
                              onClick={() => onSelectSubsite(post.subsite)}
                              className="font-semibold text-[#0f5e43] dark:text-emerald-400 hover:underline"
                            >
                              {hubCfg?.shortLabelHe || post.category}
                            </button>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <span>{formatHebrewTimeAgo(post.createdAt)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{post.city || detectedCity}</span>
                            <span aria-hidden="true">·</span>
                            <Globe className="w-3 h-3 inline opacity-75" />
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectSubsite(post.subsite)}
                        className="h-7 px-2.5 rounded-lg text-[11px] font-semibold text-[#0f5e43] dark:text-emerald-400 hover:bg-[#eff3ee] dark:hover:bg-[#132922] whitespace-nowrap shrink-0 transition-colors"
                      >
                        למתחם ←
                      </button>
                    </div>

                    {/* Post Title & Prose */}
                    <div className="px-4 pb-3 space-y-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenPost(post)}
                        className="block text-right w-full group"
                      >
                        <h3 className="font-display text-sm sm:text-base font-bold text-slate-950 dark:text-white group-hover:text-[#0f5e43] dark:group-hover:text-emerald-400 leading-snug transition-colors">
                          {post.title}
                        </h3>
                      </button>
                      <p className="text-xs sm:text-[13.5px] text-slate-700 dark:text-slate-300 leading-relaxed line-clamp-3">
                        {post.body}
                      </p>
                    </div>

                    {/* Full-Bleed Crisp Photography / Media */}
                    {displayPhoto && (
                      <button
                        type="button"
                        onClick={() => onOpenPost(post)}
                        className="block w-full bg-[#071310] overflow-hidden"
                      >
                        <img
                          src={displayPhoto}
                          alt={post.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full max-h-[380px] object-cover hover:scale-[1.01] transition-transform duration-300"
                        />
                      </button>
                    )}

                    {/* Clean Engagement Row */}
                    <div className="px-4 py-2 border-t border-[#ecefe8] dark:border-[#193028] flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onLikePost?.(post.id)}
                          className={`h-8 px-3 rounded-xl inline-flex items-center gap-1.5 font-semibold transition-colors ${
                            isLiked
                              ? 'text-[#0f5e43] dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50'
                              : 'hover:bg-[#f2f4ef] dark:hover:bg-[#132922]'
                          }`}
                        >
                          <ThumbsUp className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                          <span className="font-mono tabular-nums">{post.likesCount}</span>
                          <span className="hidden sm:inline">לייק</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenPost(post)}
                          className="h-8 px-3 rounded-xl hover:bg-[#f2f4ef] dark:hover:bg-[#132922] inline-flex items-center gap-1.5 font-semibold transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span className="font-mono tabular-nums">{post.commentsCount}</span>
                          <span className="hidden sm:inline">תגובות</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onSharePost?.(post)}
                          className="h-8 px-3 rounded-xl hover:bg-[#f2f4ef] dark:hover:bg-[#132922] inline-flex items-center gap-1.5 font-semibold transition-colors"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">שתף</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenPost(post)}
                        className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-[#0f5e43] dark:hover:text-emerald-400 whitespace-nowrap"
                      >
                        קרא עוד
                      </button>
                    </div>
                  </article>
                );
              })}

              {/* Quick Explore All Banners CTA at Bottom of Feed */}
              <button
                type="button"
                onClick={() => setFeedView('hub_banners')}
                className="w-full py-3 rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] hover:border-[#0f5e43] text-xs font-bold text-[#0f5e43] dark:text-emerald-400 inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Compass className="w-4 h-4" />
                <span>צפה בכל 19 מתחמי הפורטל בבאנרים</span>
              </button>
            </div>
          )}
        </section>

        {/* ── LEFT STICKY OPEN RAIL (RTL End · Spotlight, Global Travel & Live Online Contacts) ── */}
        <aside
          aria-label="מומלץ, עולם ואנשי קשר מחוברים"
          className="hidden xl:flex flex-col w-[268px] 2xl:w-[300px] shrink-0 sticky top-[62px] max-h-[calc(100dvh-112px)] overflow-y-auto no-scrollbar pb-6 space-y-4"
        >
          {/* Featured Hub / Spotlight (Matching Top-Left Card of Screenshot) */}
          <div className="space-y-2">
            <div className="px-1 text-xs font-bold text-slate-500 dark:text-slate-400">
              מומלץ היום בפורטל
            </div>
            <button
              type="button"
              onClick={() => onSelectSubsite('dating')}
              className="w-full p-2 rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center gap-2.5 text-right transition-colors"
            >
              <img
                src={datingBannerImg}
                alt="היכרויות וחברים"
                referrerPolicy="no-referrer"
                className="w-20 h-16 rounded-xl object-cover shrink-0 border border-[#e2e5dc] dark:border-[#1c352c]"
              />
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                  היכרויות וחברים · סוויפ מותאם אישית
                </div>
                <div className="text-[11px] text-[#0f5e43] dark:text-emerald-400 truncate">
                  זוגיות, חברות או תחביבים
                </div>
              </div>
            </button>
          </div>

          <div className="border-t border-[#e2e5dc] dark:border-[#1c352c]" />

          {/* Global Travel Passport & Events */}
          <div className="space-y-2">
            <div className="px-1 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                דרכון גלובלי ואירועים
              </span>
              <span className="text-[11px] font-semibold text-[#0f5e43] dark:text-emerald-400">
                {activeZone.shortHe}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                if (onLaunchTravelGroup) {
                  onLaunchTravelGroup(activeZone.id, activeZone.featuredGroupsHe[0] || activeZone.labelHe);
                } else {
                  onSelectSubsite(activeZone.recommendedSubsite);
                }
              }}
              className="w-full p-2 rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center gap-2.5 text-right transition-colors"
            >
              <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0f5e43] to-[#c79236] text-white flex items-center justify-center shrink-0">
                <Gift className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-white leading-snug">
                  קבוצות פעילות ב{activeZone.shortHe} ({activeZone.citiesHe})
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {activeZone.featuredGroupsHe.slice(0, 2).join(' · ')}
                </div>
              </div>
            </button>

            <div className="flex flex-wrap gap-1 px-1">
              {GLOBAL_TRAVEL_ZONES.map((zone) => {
                const selected = zone.id === activeZone.id;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => onSelectTravelZone?.(zone.id)}
                    className={`h-7 px-2 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      selected
                        ? 'theme-accent-btn'
                        : 'bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-slate-600 dark:text-slate-300 hover:border-[#0f5e43]'
                    }`}
                  >
                    {zone.shortHe}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[#e2e5dc] dark:border-[#1c352c]" />

          {/* Online Contacts (Click to Start 1-on-1 Live Chat) */}
          <div className="space-y-1.5">
            <div className="px-1 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                אנשי קשר וצ׳אט חי
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onJoinVideoCall?.()}
                  title="שיחת וידאו בחדר"
                  aria-label="שיחת וידאו בחדר"
                  className="w-7 h-7 rounded-lg hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center justify-center text-slate-500 hover:text-[#0f5e43] dark:hover:text-emerald-400"
                >
                  <Video className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenChat?.()}
                  title="פתח את חלונית הצ׳אט החי"
                  aria-label="פתח צ׳אט חי"
                  className="w-7 h-7 rounded-lg hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center justify-center text-slate-500 hover:text-[#0f5e43] dark:hover:text-emerald-400"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-0.5">
              {onlineContacts.map((member) => (
                <div
                  key={member.uid}
                  className="px-1.5 py-1 rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center gap-1.5 transition-colors group"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenProfilePeek) {
                        onOpenProfilePeek(member);
                      } else if (onStartDirectChat) {
                        onStartDirectChat(member.uid, member.displayName);
                      } else {
                        onOpenChat?.();
                      }
                    }}
                    title={`הצג כרטיס פרופיל של ${member.displayName}`}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-right py-0.5"
                  >
                    <div className="relative shrink-0">
                      <UserAvatar
                        src={member.avatarUrl}
                        name={member.displayName}
                        size="sm"
                      />
                      <span
                        aria-label="מחובר"
                        className="w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#f8f7f2] dark:border-[#071310] absolute -bottom-0.5 -left-0.5"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {member.displayName}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {member.city || 'ישראל'}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onStartDirectChat) {
                        onStartDirectChat(member.uid, member.displayName);
                      } else {
                        onOpenChat?.();
                      }
                    }}
                    title={`פתח צ׳אט מהיר עם ${member.displayName}`}
                    aria-label={`צ׳אט מהיר עם ${member.displayName}`}
                    className="w-7 h-7 rounded-lg opacity-75 group-hover:opacity-100 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 text-[#0f5e43] dark:text-emerald-400 flex items-center justify-center shrink-0 transition-all"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
