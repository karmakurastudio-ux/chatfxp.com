import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { cleanDisplayText } from '../utils/cleanDisplayText';
import { SubtleAdCard } from './SubtleAdCard';
import {
  ArrowUpLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Compass,
  ExternalLink,
  Feather,
  Film,
  Flag,
  Flame,
  Gamepad2,
  Gift,
  Globe,
  Hash,
  Headphones,
  Heart,
  HelpCircle,
  Image as ImageIcon,
  LayoutGrid,
  MapPin,
  MessageCircle,
  MessageSquare,
  Moon,
  Music2,
  Newspaper,
  PanelRightClose,
  PanelRightOpen,
  Plane,
  Plus,
  Rocket,
  Share2,
  Smile,
  Sparkles,
  Store,
  TrendingUp,
  Trophy,
  Clock,
  Users,
  Video,
  X,
  Zap,
} from 'lucide-react';
import type { PersonalSpaceData } from '../data/ageAndPersonalSpace';
import type { UserBelongingProfile } from '../data/siteManifest';
import type { PortalNotification } from '../hooks/useFollowNotifications';
import {
  GLOBAL_TRAVEL_ZONES,
  UNIFIED_SORT_MODES,
  getGlobalTravelZone,
  type GlobalTravelZoneId,
  type UnifiedFeedSortMode,
} from '../config/interestsAndTravel';
import { SUBSITES, type PortalPost, type PublicProfile, type SubsiteId } from '../types/portal';
import type { HevrutaGroup, TraditionLevel } from '../types/portalSuite';
import {
  DISCOVERY_PUBLIC_CHANNELS,
  loadDiscoveryJoinedIds,
  saveDiscoveryJoinedIds,
} from '../services/liveSources';
import { HEVRUTA_STUDY_GROUPS, SHIDDUCH_PROFILES } from '../services/traditionModeService';
import { formatHebrewTimeAgo } from '../utils/formatters';
import { buildPetTreatMessage, emitPetHappyHop, loadSavedPetChoice } from '../utils/petCompanion';
import { UserAvatar } from './PortalLogo';
import { HUB_CASCADE_GROUPS, type HubSubItemAction } from './PortalHubsDrawer';
import { PostReactionBar } from './PostReactionBar';
import { MultiSourceLiveFeed } from './MultiSourceLiveFeed';
import { FeaturedHotRoomsStrip } from './FeaturedHotRoomsStrip';
import { findHotRoomByIdOrTitle, type FeaturedHotRoom } from '../data/trendingSeed';
import type { RoomHubInitialPrefill } from './RoomHubSheetModal';
import { DailyNuggetCard } from './DailyNuggetCard';
import { useDailyFeedNuggets } from '../hooks/useDailyFeedNuggets';
import type { LiveFeedSourceCategory } from '../services/multiSourceFeedService';
import { DailyPasukAndRabbiCard, ShabbatQuietBanner } from './DailyPasukAndRabbiCard';
import { ZeroFriendsDashboard } from './ZeroFriendsDashboard';
import { RightDrawerConsolidatedTools } from './drawer/RightDrawerConsolidatedTools';
import { AnonymousConfessionCard } from './AnonymousConfessionCard';
import type { SemanticMatchResult } from '../config/affiliates';
import { emitLivingMemorySignal } from '../hooks/useLivingProfile';
import { observePostInView, sendCoreOsEvent } from '../lib/coreOsClient';
import {
  getSideFeedClickScores,
  prioritizeByClickScores,
  recordSideFeedClick,
  SOLDIER_QUICK_POST_PROMPTS,
} from '../lib/portalPulseAndDrops';

import stageBannerImg from '../assets/images/banner_stage_literature_1797438177504.webp';
import datingBannerImg from '../assets/images/banner_dating_connections_1797438179230.webp';
import askBannerImg from '../assets/images/banner_ask_community_1797438180664.webp';
import radarBannerImg from '../assets/images/banner_radar_geeks_1797438177777.webp';
import forumsBannerImg from '../assets/images/feat_community_forums_1797249775510.webp';
import nightlifeBannerImg from '../assets/images/feat_music_nightlife_1797249788629.webp';
import partnersBannerImg from '../assets/images/feat_travel_partners_1797249775437.webp';
import marketplaceBannerImg from '../assets/images/feat_marketplace_deals_1797249776563.webp';
import memeBannerImg from '../assets/images/feat_memes_comedy_1797249774593.webp';
import techBannerImg from '../assets/images/feat_hardware_tech_1797249776648.webp';
import proudBannerImg from '../assets/images/proud_telaviv_pride_1797079826167.webp';
import thailandHeroImg from '../assets/images/thailand_portal_hero_1797340556172.webp';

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
  friendUids?: Set<string>;
  activeSubsite?: SubsiteId;
  isHomeHubOpen?: boolean;
  likedPostIds?: Set<string>;
  isMediaPlaying?: boolean;
  mediaPlaybackTitle?: string;
  onSelectSubsite: (subsite: SubsiteId) => void;
  onSelectSubItem?: (action: HubSubItemAction) => void;
  onToggleHobby: (hobbyId: string) => void;
  onOpenPersonalSpace: (tab?: 'avatar' | 'music' | 'videos' | 'hobbies') => void;
  onOpenNewPost: () => void;
  onOpenQuickPost?: (
    mode: 'default' | 'photo' | 'video' | 'meme' | 'music' | 'question',
    prefill?: { subsite?: SubsiteId; title?: string; body?: string },
  ) => void;
  onOpenRoomHub?: (room: FeaturedHotRoom, prefill?: RoomHubInitialPrefill) => void;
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
  realFriendsCount?: number;
  onOpenInviteFriends?: () => void;
  userLocale?: string;
  userTimeZone?: string;
  claimedToday?: boolean;
  justCelebratedStreak?: boolean;
  onClaimDailyStreak?: () => boolean;
  onReportPost?: (post: PortalPost) => void;
  onQuickPublishAnonymous?: (payload: {
    mood: 'confession' | 'dilemma' | 'advice' | 'secret_praise';
    title: string;
    body: string;
    city: string;
  }) => Promise<void>;
  traditionLevel?: TraditionLevel;
  shabbatQuietMode?: boolean;
  onToggleShabbatQuietMode?: () => void;
  onOpenSpirituality?: () => void;
  onOpenSpiritualityModule?: (
    mod: 'horoscope' | 'tradition' | 'mystic_tools',
    section?: 'shabbat' | 'airport',
  ) => void;
  liveRefreshIntervalSec?: number;
  liveRefreshPaused?: boolean;
  onChangeLiveRefreshInterval?: (sec: number) => void;
  onToggleLiveRefreshPaused?: () => void;
  passportOffer?: SemanticMatchResult | null;
  dealsOffers?: readonly SemanticMatchResult[];
  digestOffer?: SemanticMatchResult | null;
  isDigestChipDismissed?: boolean;
  onDismissDigestChip?: (offerId?: string) => void;
  onClickAffiliateOffer?: (offerId: string, cooldownHours: number) => void;
  sortMode?: UnifiedFeedSortMode;
  onChangeSortMode?: (mode: UnifiedFeedSortMode) => void;
  onNotify?: (msg: string) => void;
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

type HomeFeedViewId =
  | 'open_feed'
  | 'groups'
  | 'shidduchim'
  | 'hub_banners'
  | 'hot'
  | 'travel_nightlife'
  | 'tech_radar';

interface VisualHubBanner {
  id: SubsiteId;
  titleHe: string;
  taglineHe: string;
  actionHe: string;
  image: string;
  icon: typeof Feather;
}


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
    id: 'sc-hamshush',
    labelHe: 'חמשוש, מסיבות והיכרויות',
    subsite: 'nightlife',
    image: nightlifeBannerImg,
  },
  {
    id: 'sc-after-army',
    labelHe: 'שותפים לטיול אחרי צבא',
    subsite: 'partners',
    zoneId: 'thailand',
    image: thailandHeroImg,
  },
  {
    id: 'sc-highschool',
    labelHe: 'חברים מהתיכון ומחזור',
    subsite: 'hevre',
    image: forumsBannerImg,
  },
  {
    id: 'sc-tech',
    labelHe: 'הייטק, טכנולוגיה וגאדג׳טים',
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
    id: 'sc-travel',
    labelHe: 'טיפים לטיולים ופינות נסתרות',
    subsite: 'partners',
    zoneId: 'europe',
    image: partnersBannerImg,
  },
];

const FEED_VIEW_TABS: ReadonlyArray<{ id: HomeFeedViewId; labelHe: string }> = [
  { id: 'open_feed', labelHe: 'פיד פתוח' },
  { id: 'hot', labelHe: 'חם עכשיו' },
  { id: 'groups', labelHe: 'קבוצות' },
];

const JOINED_GROUPS_STORAGE_KEY = 'chatfxp-joined-groups-v1';
const INVITE_BANNER_DISMISSED_KEY = 'chatfxp-invite-banner-dismissed-v1';
const RIGHT_RAIL_COLLAPSED_KEY = 'chatfxp-right-rail-collapsed-v1';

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
    id: 'grp-hamshush-parties',
    titleHe: 'חמשוש, מסיבות והיכרויות',
    categoryHe: 'חיי לילה וסופ״ש',
    membersLabel: '112 אלף חברים',
    postsPerDay: 118,
    descHe: 'מסיבות סופ״ש, ברים, ליינים חמים וזרימות ספונטניות לחיילים, סטודנטים וצעירים בכל הארץ.',
    latestTopicHe: 'מי יוצא הערב בחמשוש? המלצות לליינים חזקים בתל אביב ובצפון',
    latestAuthorHe: 'דניאל מזרחי',
    targetSubsite: 'nightlife',
    image: nightlifeBannerImg,
  },
  {
    id: 'grp-after-army-trip',
    titleHe: 'שותפים לטיול אחרי צבא · תאילנד, דרום אמריקה ואירופה',
    categoryHe: 'טיול אחרי צבא',
    membersLabel: '148 אלף חברים',
    postsPerDay: 96,
    descHe: 'מוצאים שותפים לטיול הגדול אחרי השחרור, מסלולים בדרום אמריקה ותאילנד, וטיפים לחיסכון בטיסות.',
    latestTopicHe: 'משתחרר בחודש הבא — מי טס לתאילנד או פרו באוקטובר?',
    latestAuthorHe: 'עומר לוי',
    targetSubsite: 'partners',
    zoneId: 'thailand',
    image: thailandHeroImg,
  },
  {
    id: 'grp-highschool-reunion',
    titleHe: 'חברים מהתיכון ומחזור · חיבורים וזיכרונות',
    categoryHe: 'תיכון ומחזור',
    membersLabel: '96 אלף חברים',
    postsPerDay: 68,
    descHe: 'מתחברים מחדש עם חברים מהשכבה, מהתיכון ומהשירות, מארגנים פגישות מחזור ומשתפים סיפורים.',
    latestTopicHe: 'מי כאן מתיכון באזור המרכז או חיפה? כתבו מחזור ובואו נמצא חבר׳ה!',
    latestAuthorHe: 'נועה כהן',
    targetSubsite: 'hevre',
    image: forumsBannerImg,
  },
  {
    id: 'grp-ai-hitech',
    titleHe: 'הייטק, טכנולוגיה וסטארטאפים בישראל',
    categoryHe: 'טכנולוגיה והייטק',
    membersLabel: '194 אלף חברים',
    postsPerDay: 140,
    descHe: 'הדיונים החמים ביותר על חומרה, שיגורי חלל, רכבים חשמליים, משכורות וטיפים לראיונות עבודה.',
    latestTopicHe: 'איזה שדרוג חומרה או כלי עבודה באמת חסך לכם זמן השבוע?',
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
  userBelonging: _userBelonging,
  streakDays: _streakDays,
  karmaPoints: _karmaPoints,
  myOwnPostsCount: _myOwnPostsCount,
  recentPosts,
  unreadBySubsite,
  communityMembers = [],
  friendUids,
  activeSubsite,
  isHomeHubOpen = true,
  likedPostIds,
  isMediaPlaying: _isMediaPlaying = false,
  mediaPlaybackTitle: _mediaPlaybackTitle = '',
  onSelectSubsite,
  onSelectSubItem,
  onOpenNewPost,
  onOpenQuickPost,
  onOpenRoomHub,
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
  onOpenQuickSetup: _onOpenQuickSetup,
  liveTrends = [],
  onOpenProfile: _onOpenProfile,
  onRequireLogin,
  onOpenChat,
  onJoinVideoCall,
  realFriendsCount = 0,
  onOpenInviteFriends,
  userLocale,
  userTimeZone,
  claimedToday: _claimedToday = false,
  justCelebratedStreak: _justCelebratedStreak = false,
  onClaimDailyStreak: _onClaimDailyStreak,
  onReportPost,
  onQuickPublishAnonymous: _onQuickPublishAnonymous,
  traditionLevel = 'secular',
  shabbatQuietMode = false,
  onToggleShabbatQuietMode,
  onOpenSpirituality,
  onOpenSpiritualityModule,
  liveRefreshIntervalSec = 90,
  liveRefreshPaused = false,
  onChangeLiveRefreshInterval,
  onToggleLiveRefreshPaused,
  passportOffer = null,
  dealsOffers = [],
  digestOffer: _digestOffer = null,
  isDigestChipDismissed: _isDigestChipDismissed = false,
  onDismissDigestChip: _onDismissDigestChip,
  onClickAffiliateOffer,
  sortMode = 'best',
  onChangeSortMode,
  onNotify,
}: PortalHomeHubProps) {
  const [feedView, setFeedView] = useState<HomeFeedViewId>('open_feed');
  const [liveFeedCategory, setLiveFeedCategory] = useState<LiveFeedSourceCategory>('all');
  const dailyNuggets = useDailyFeedNuggets();
  const [selectedBestOfId, setSelectedBestOfId] = useState<string>('all_best');
  const [locationScope, setLocationScope] = useState<'all' | 'near_me'>('all');
  const [expandedRailGroupId, setExpandedRailGroupId] = useState<string | null>(null);
  const [showMoreRailHubs, setShowMoreRailHubs] = useState(false);
  const [joinedGroupIds, setJoinedGroupIds] = useState<string[]>(loadJoinedGroups);
  const [joinedChannelIds, setJoinedChannelIds] = useState<string[]>(loadDiscoveryJoinedIds);
  const [hevrutaTrackFilter, setHevrutaTrackFilter] = useState<'הכל' | HevrutaGroup['genderTrack']>('הכל');
  const [observantContactFilter, setObservantContactFilter] = useState<'הכל' | 'ישיבה' | 'שכונה' | 'חוגי לימוד'>('הכל');
  const [requestedShidduchIds, setRequestedShidduchIds] = useState<string[]>([]);
  const [composerExpanded, setComposerExpanded] = useState(false);
  const [topicsMenuOpen, setTopicsMenuOpen] = useState(false);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [passportExpanded, setPassportExpanded] = useState(false);
  const [showAllPublicChannels, setShowAllPublicChannels] = useState(false);
  const [discoveryPanelOpen, setDiscoveryPanelOpen] = useState(false);
  const [sideFeedScores, setSideFeedScores] = useState<Record<string, number>>(
    getSideFeedClickScores,
  );
  const filterStripContainerRef = useRef<HTMLDivElement>(null);

  const trackSideFeedClick = (key: string) => {
    setSideFeedScores(recordSideFeedClick(key));
  };

  const prioritizedRailShortcuts = useMemo(
    () =>
      prioritizeByClickScores(
        RAIL_SHORTCUTS,
        (sc) => [sc.subsite, sc.id, ...(sc.zoneId ? [sc.zoneId] : [])],
        sideFeedScores,
      ),
    [sideFeedScores],
  );

  const prioritizedCommunityGroups = useMemo(
    () =>
      prioritizeByClickScores(
        COMMUNITY_GROUPS,
        (g) => [g.targetSubsite, g.id, ...(g.zoneId ? [g.zoneId] : [])],
        sideFeedScores,
      ),
    [sideFeedScores],
  );

  const prioritizedPublicChannels = useMemo(
    () =>
      prioritizeByClickScores(
        DISCOVERY_PUBLIC_CHANNELS,
        (ch) => [ch.subsiteTarget, ch.id],
        sideFeedScores,
      ),
    [sideFeedScores],
  );

  const isObservantMode = traditionLevel === 'observant';
  const isTraditionalOrObservant = traditionLevel === 'traditional' || traditionLevel === 'observant';
  const isColdStartZeroFriends = !isSignedIn || realFriendsCount === 0;

  const toggleJoinChannel = (channelId: string, titleHe: string) => {
    setJoinedChannelIds((prev) => {
      const exists = prev.includes(channelId);
      const next = exists ? prev.filter((id) => id !== channelId) : [...prev, channelId];
      saveDiscoveryJoinedIds(next);
      if (!exists) {
        void sendCoreOsEvent('group_joined', {
          groupId: channelId,
          titleHe,
          kind: 'channel',
        });
      }
      onNotify?.(exists ? `עזבת את הערוץ "${titleHe}"` : `הצטרפת לערוץ הציבורי "${titleHe}"!`);
      return next;
    });
  };
  const [inviteBannerDismissed, setInviteBannerDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(INVITE_BANNER_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [rightRailCollapsed, setRightRailCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(RIGHT_RAIL_COLLAPSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!topicsMenuOpen && !sortMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        filterStripContainerRef.current &&
        !filterStripContainerRef.current.contains(e.target as Node)
      ) {
        setTopicsMenuOpen(false);
        setSortMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTopicsMenuOpen(false);
        setSortMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [topicsMenuOpen, sortMenuOpen]);

  const dismissInviteBanner = () => {
    setInviteBannerDismissed(true);
    try {
      window.localStorage.setItem(INVITE_BANNER_DISMISSED_KEY, '1');
    } catch {
      // ignore
    }
  };

  const toggleRightRail = () => {
    setRightRailCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(RIGHT_RAIL_COLLAPSED_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleJoinGroup = (groupId: string) => {
    setJoinedGroupIds((prev) => {
      const exists = prev.includes(groupId);
      const next = exists
        ? prev.filter((id) => id !== groupId)
        : [...prev, groupId];
      try {
        window.localStorage.setItem(JOINED_GROUPS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      if (!exists) {
        const matchedGrp = COMMUNITY_GROUPS.find((g) => g.id === groupId);
        void sendCoreOsEvent('group_joined', {
          groupId,
          titleHe: matchedGrp?.titleHe || groupId,
          kind: 'group',
        });
      }
      return next;
    });
  };

  const activeZone = getGlobalTravelZone(travelZoneId);

  const feedPosts = useMemo(() => {
    let base = [...(recentPosts ?? [])];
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
    if (locationScope === 'near_me' && detectedCity) {
      const localMatches = base.filter(
        (p) => (p.city || '').includes(detectedCity) || detectedCity.includes(p.city || '___'),
      );
      if (localMatches.length > 0) {
        base = localMatches;
      }
    }

    // Default open_feed acts as a live cross-site aggregator: interleave top posts across distinct subsites
    if (feedView === 'open_feed' && selectedBestOfId === 'all_best' && base.length > 3) {
      const scored = [...base].sort((a, b) => {
        const scoreA = a.likesCount + a.commentsCount * 2.2 + (a.imageUrl ? 6 : 0) + (a.pollOptions?.length ? 8 : 0);
        const scoreB = b.likesCount + b.commentsCount * 2.2 + (b.imageUrl ? 6 : 0) + (b.pollOptions?.length ? 8 : 0);
        return scoreB - scoreA;
      });
      const buckets = new Map<string, PortalPost[]>();
      for (const post of scored) {
        const key = post.subsite || 'forum';
        const list = buckets.get(key) || [];
        list.push(post);
        buckets.set(key, list);
      }
      const queues = Array.from(buckets.values());
      const interleaved: PortalPost[] = [];
      let added = true;
      while (added) {
        added = false;
        for (const q of queues) {
          const next = q.shift();
          if (next) {
            interleaved.push(next);
            added = true;
          }
        }
      }
      return interleaved;
    }

    return base;
  }, [recentPosts, feedView, selectedBestOfId, locationScope, detectedCity]);

  const sanitizePublicText = (value?: string): string => {
    if (!value) return '';
    return cleanDisplayText(
      value
        .replace(/\s*\(\s*System[^)]*\)\s*/gi, ' ')
        .replace(/\[\s*ארכיון מערכת\s*\]\s*/g, ''),
    );
  };

  const onlineContacts = useMemo(() => {
    const myUid = profile?.uid;
    const isRealFriend = (uid: string) => Boolean(friendUids?.has(uid));

    const recentSubsiteByAuthor = new Map<string, SubsiteId>();
    for (const p of recentPosts ?? []) {
      if (p.authorId && !recentSubsiteByAuthor.has(p.authorId) && !p.isAnonymous) {
        recentSubsiteByAuthor.set(p.authorId, p.subsite);
      }
    }

    const fallbackStatuses = [
      'במתחם מימים',
      'בפורומים',
      'מחובר/ת',
      'במתחם חיי לילה',
      'מחובר/ת עכשיו',
    ];

    const filtered = (communityMembers ?? []).filter((m) => m.uid && m.uid !== myUid);
    const personalFriends = filtered.filter((m) => isRealFriend(m.uid));
    const communityActive = filtered.filter((m) => !isRealFriend(m.uid));

    // Order strictly: personal friends first, followed by 3–4 active community members online
    const ordered = [...personalFriends, ...communityActive.slice(0, Math.max(4, personalFriends.length > 0 ? 3 : 4))];

    return ordered.map((member, idx) => {
      const activeHub = recentSubsiteByAuthor.get(member.uid);
      const hubLabel = activeHub ? SUBSITES.find((s) => s.id === activeHub)?.shortLabelHe : undefined;
      const statusHe = isRealFriend(member.uid)
        ? hubLabel
          ? `חבר/ה · ב${hubLabel}`
          : 'חבר/ה · מחובר/ת'
        : hubLabel
          ? `במתחם ${hubLabel}`
          : fallbackStatuses[idx % fallbackStatuses.length];

      return {
        member,
        isFriend: isRealFriend(member.uid),
        statusHe,
      };
    });
  }, [communityMembers, profile?.uid, friendUids, recentPosts]);

  const railActiveClass =
    "relative overflow-hidden bg-emerald-500/20 border border-emerald-500/45 dark:border-emerald-400/35 text-emerald-950 dark:text-white font-semibold shadow-[0_0_16px_rgba(16,185,129,0.26)] before:content-[''] before:absolute before:right-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-l-full before:bg-emerald-500 dark:before:bg-emerald-400 before:shadow-[0_0_10px_rgba(52,211,153,0.95)]";

  return (
    <div dir="rtl" className="w-full pb-20">
      <div className="flex items-start gap-3.5 xl:gap-5">
        {/* ── RIGHT STICKY FROSTED-GLASS NAVIGATION RAIL (Narrowed & Collapsible to 60px Icon Rail) ── */}
        <aside
          aria-label="ניווט ראשי וקיצורים"
          className={`hidden lg:flex flex-col shrink-0 sticky top-[56px] max-h-[calc(100dvh-102px)] overflow-y-auto overflow-x-hidden no-scrollbar rounded-2xl bg-white/75 dark:bg-[#071813]/82 border border-white/40 border-l border-l-white/40 dark:border-emerald-200/18 shadow-lg transition-[width,padding] duration-200 ${
            rightRailCollapsed ? 'w-[60px] p-1.5 items-center space-y-1' : 'w-[228px] xl:w-[240px] max-w-[240px] p-2 space-y-0.5'
          }`}
        >
          {/* Compact Rail Header with Collapse/Expand Toggle (No Duplicate DNA Profile Block) */}
          <div className={`w-full flex items-center pb-1 ${rightRailCollapsed ? 'justify-center' : 'justify-between px-1.5'}`}>
            {!rightRailCollapsed && (
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                מתחמי הפורטל
              </span>
            )}
            <button
              type="button"
              onClick={toggleRightRail}
              title={rightRailCollapsed ? 'הרחב סרגל צד' : 'כווץ לסרגל אייקונים'}
              aria-label={rightRailCollapsed ? 'הרחב סרגל צד' : 'כווץ לסרגל אייקונים'}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:text-[var(--theme-accent-text)] dark:text-slate-300 dark:hover:text-emerald-400 hover:bg-white/75 dark:hover:bg-[#112c24]/80 transition-colors shrink-0"
            >
              {rightRailCollapsed ? (
                <PanelRightOpen className="w-4 h-4" />
              ) : (
                <PanelRightClose className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* News & Live Feed */}
          {(() => {
            const isNewsActive = !isHomeHubOpen && activeSubsite === 'news';
            return (
              <button
                type="button"
                onClick={() => onSelectSubsite('news')}
                title="חדשות ומבזקים"
                aria-current={isNewsActive ? 'page' : undefined}
                className={`w-full rounded-xl flex items-center transition-all duration-150 ${
                  isNewsActive
                    ? railActiveClass
                    : 'border border-transparent hover:bg-[#eaece4] dark:hover:bg-[#11241e]'
                } ${rightRailCollapsed ? 'justify-center p-1.5' : 'px-2 py-1.5 gap-2 text-right'}`}
              >
                <span
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    isNewsActive
                      ? 'bg-emerald-500/25 text-[var(--theme-accent-text)]'
                      : 'bg-emerald-100/80 dark:bg-emerald-950/60 text-[var(--theme-accent-text)]'
                  }`}
                >
                  <Newspaper className="w-4 h-4" />
                </span>
                {!rightRailCollapsed && (
                  <span
                    className={`text-[13px] truncate ${
                      isNewsActive
                        ? 'text-emerald-950 dark:text-white font-semibold'
                        : 'font-semibold text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    חדשות ומבזקים
                  </span>
                )}
              </button>
            );
          })()}

          {/* Reels, Podcasts & YouTube Video Hub */}
          <button
            type="button"
            onClick={() => onOpenReelsVideo?.()}
            title="רילס, סטנדאפ ומוזיקה"
            className={`w-full rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center transition-colors ${
              rightRailCollapsed ? 'justify-center p-1.5' : 'px-2 py-1.5 gap-2 text-right'
            }`}
          >
            <span className="w-8 h-8 rounded-xl bg-rose-100/80 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <Film className="w-4 h-4" />
            </span>
            {!rightRailCollapsed && (
              <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                רילס, סטנדאפ ומוזיקה
              </span>
            )}
          </button>

          {/* Games & Daily Challenges Hub */}
          {onOpenGames && (
            <button
              type="button"
              onClick={onOpenGames}
              title="משחקים, טריוויה ואתגרים"
              className={`w-full rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center transition-colors ${
                rightRailCollapsed ? 'justify-center p-1.5' : 'px-2 py-1.5 gap-2 text-right'
              }`}
            >
              <span className="w-8 h-8 rounded-xl bg-amber-100/80 dark:bg-amber-950/40 text-amber-700 dark:text-[#e2b35b] flex items-center justify-center shrink-0">
                <Gamepad2 className="w-4 h-4" />
              </span>
              {!rightRailCollapsed && (
                <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                  משחקים, טריוויה ואתגרים
                </span>
              )}
            </button>
          )}

          {/* Cascading Hub Groups (High-contrast emerald active highlight with glowing 3px RTL indicator bar) */}
          {HUB_CASCADE_GROUPS.slice(0, 6).map((group) => {
            const Icon = group.icon;
            const isExpanded = !rightRailCollapsed && expandedRailGroupId === group.id;
            const isGroupActive =
              !isHomeHubOpen &&
              activeSubsite !== undefined &&
              (activeSubsite === group.hubId ||
                group.subItems.some((s) => s.targetSubsite === activeSubsite));
            return (
              <div key={group.id} className="w-full space-y-0.5">
                <div
                  className={`flex items-center rounded-xl transition-all duration-150 ${
                    isGroupActive
                      ? railActiveClass
                      : 'border border-transparent hover:bg-[#eaece4] dark:hover:bg-[#11241e]'
                  } ${rightRailCollapsed ? 'justify-center' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSubsite(group.hubId)}
                    title={group.labelHe}
                    aria-current={isGroupActive ? 'page' : undefined}
                    className={`flex items-center transition-colors ${
                      rightRailCollapsed ? 'justify-center p-1.5 w-full' : 'flex-1 min-w-0 px-2 py-1.5 gap-2 text-right'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isGroupActive
                          ? 'bg-emerald-500/25 text-[var(--theme-accent-text)]'
                          : 'bg-[var(--theme-accent-soft)] dark:bg-[var(--theme-accent-soft)] text-[var(--theme-accent-text)]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    {!rightRailCollapsed && (
                      <span
                        className={`text-[13px] truncate ${
                          isGroupActive
                            ? 'text-emerald-950 dark:text-white font-semibold'
                            : 'font-semibold text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {group.labelHe}
                      </span>
                    )}
                  </button>

                  {!rightRailCollapsed && (
                    <button
                      type="button"
                      onClick={() => setExpandedRailGroupId((prev) => (prev === group.id ? null : group.id))}
                      aria-label={`הצג תתי-נושאים של ${group.labelHe}`}
                      aria-expanded={isExpanded}
                      className={`w-7 h-7 ml-1 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        isGroupActive
                          ? 'text-[var(--theme-accent-text)] hover:bg-[var(--theme-accent-soft)]'
                          : 'text-slate-400 hover:text-[var(--theme-accent-text)]'
                      }`}
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>

                {isExpanded && (
                  <div className="pr-9 pl-2 pb-1 space-y-0.5">
                    {group.subItems.map((sub) => {
                      const isSubActive = !isHomeHubOpen && activeSubsite === sub.targetSubsite;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            if (onSelectSubItem) onSelectSubItem(sub);
                            else onSelectSubsite(sub.targetSubsite);
                          }}
                          aria-current={isSubActive ? 'page' : undefined}
                          className={`w-full py-1 px-2 rounded-lg text-right text-xs flex items-center justify-between gap-1.5 transition-all duration-150 ${
                            isSubActive
                              ? railActiveClass
                              : 'border border-transparent font-medium text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-[var(--theme-accent-soft)] hover:text-[var(--theme-accent-text)]'
                          }`}
                        >
                          <span className="truncate">{sub.labelHe}</span>
                          <ChevronLeft className={`w-3 h-3 shrink-0 ${isSubActive ? 'opacity-100 text-[var(--theme-accent-text)]' : 'opacity-50'}`} />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* Standard Music Nav Link (No Embedded Live Player Card) */}
          <button
            type="button"
            onClick={() => onOpenMusicDock?.()}
            title="מוזיקה ומגה-מיקס"
            className={`w-full rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center transition-colors ${
              rightRailCollapsed ? 'justify-center p-1.5' : 'px-2 py-1.5 gap-2 text-right'
            }`}
          >
            <span className="w-8 h-8 rounded-xl bg-amber-100/80 dark:bg-amber-950/40 text-[#b07d24] dark:text-[#e2b35b] flex items-center justify-center shrink-0">
              <Headphones className="w-4 h-4" />
            </span>
            {!rightRailCollapsed && (
              <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                מוזיקה ומגה-מיקס
              </span>
            )}
          </button>

          {/* Consolidated Collapsible Spirituality, Zmanim & Airport Tools (Migrated from removed Mega-Menu, tradition-aware) */}
          <RightDrawerConsolidatedTools
            variant="rail"
            iconOnly={rightRailCollapsed}
            traditionLevel={traditionLevel}
            activeSubsite={isHomeHubOpen ? undefined : activeSubsite}
            onSelectSubsite={onSelectSubsite}
            onOpenHoroscope={() =>
              onOpenSpiritualityModule ? onOpenSpiritualityModule('horoscope') : onOpenSpirituality?.()
            }
            onOpenTradition={() =>
              onOpenSpiritualityModule
                ? onOpenSpiritualityModule('tradition', 'shabbat')
                : onOpenSpirituality?.()
            }
            onOpenMysticTools={() =>
              onOpenSpiritualityModule
                ? onOpenSpiritualityModule('mystic_tools')
                : onOpenSpirituality?.()
            }
            onOpenAirportLoad={() =>
              onOpenSpiritualityModule
                ? onOpenSpiritualityModule('mystic_tools', 'airport')
                : onOpenSpirituality?.()
            }
          />

          {/* Show More / Less Hubs (Hidden in collapsed icon rail) */}
          {!rightRailCollapsed && (
            <>
              <button
                type="button"
                onClick={() => setShowMoreRailHubs((v) => !v)}
                className="w-full px-2 py-1.5 rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center gap-2 text-right transition-colors"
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
                  {EXTRA_RAIL_HUBS.map((item) => {
                    const isExtraActive = !isHomeHubOpen && activeSubsite === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          trackSideFeedClick(item.id);
                          onSelectSubsite(item.id);
                        }}
                        aria-current={isExtraActive ? 'page' : undefined}
                        className={`w-full px-2.5 py-1.5 rounded-lg text-right text-xs transition-all duration-150 ${
                          isExtraActive
                            ? railActiveClass
                            : 'border border-transparent font-medium text-slate-700 dark:text-slate-300 hover:bg-[#eaece4] dark:hover:bg-[#11241e] hover:text-[var(--theme-accent-text)]'
                        }`}
                      >
                        {item.labelHe}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Hairline Divider + Your Shortcuts */}
              <div className="my-1.5 border-t border-[var(--portal-border)]" />
              <div className="px-2 pt-0.5 pb-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                הקיצורים שלך · ישראל והעולם
              </div>

              <div className="space-y-0.5">
                {prioritizedRailShortcuts.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      trackSideFeedClick(sc.subsite);
                      trackSideFeedClick(sc.id);
                      if (sc.zoneId && onLaunchTravelGroup) {
                        onLaunchTravelGroup(sc.zoneId, sc.labelHe);
                      } else {
                        onSelectSubsite(sc.subsite);
                      }
                    }}
                    className="w-full px-2 py-1 rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center gap-2 text-right transition-colors"
                  >
                    <img
                      src={sc.image}
                      alt={`${sc.labelHe} — chatfxp shortcut`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-lg object-cover shrink-0 border border-[var(--portal-border)]"
                    />
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {sc.labelHe}
                    </span>
                  </button>
                ))}
              </div>

              <div className="hidden xl:block pt-2">
                <SubtleAdCard slot="YOUR_SLOT_ID" format="vertical" />
              </div>
            </>
          )}
        </aside>

        {/* ── CENTER OPEN SOCIAL CANVAS (1-Line Scroll Filter Strip + Slim Composer + Above-the-Fold Feed) ── */}
        <section
          aria-label="פיד הפורטל הפתוח"
          className="flex-1 min-w-0 max-w-[920px] mx-auto space-y-2.5 sm:space-y-3"
        >
          <h1 className="sr-only">
            chatfxp.com — פורטל הקהילות הישראלי | Israeli Community Portal &amp; Live Feed
          </h1>

          {/* 1. ONE Compact Single-Line Horizontal Scrollable Filter Strip (Zero Wrapping on Mobile) */}
          <div ref={filterStripContainerRef} className="relative">
            <div
              role="tablist"
              aria-label="סינון פיד הפורטל"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar whitespace-nowrap py-0.5 -mx-0.5 px-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={feedView === 'open_feed' && locationScope === 'all'}
                onClick={() => {
                  setFeedView('open_feed');
                  setLocationScope('all');
                }}
                className={`h-8 px-3 rounded-full text-[12.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  feedView === 'open_feed' && locationScope === 'all'
                    ? 'theme-accent-btn font-bold shadow-xs'
                    : 'bg-white/90 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-white/10 hover:border-[var(--theme-accent)]'
                }`}
              >
                פיד פתוח
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={locationScope === 'near_me'}
                onClick={() => {
                  setFeedView('open_feed');
                  setLocationScope((prev) => (prev === 'near_me' ? 'all' : 'near_me'));
                }}
                className={`h-8 px-3 rounded-full text-[12.5px] font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer ${
                  locationScope === 'near_me'
                    ? 'theme-accent-btn font-bold shadow-xs'
                    : 'bg-white/90 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-white/10 hover:border-[var(--theme-accent)]'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>לידי / מקומי</span>
              </button>

              {FEED_VIEW_TABS.filter((t) => t.id !== 'open_feed').map((tab) => {
                const active = feedView === tab.id;
                const dynamicLabel =
                  tab.id === 'groups' && isObservantMode ? 'חברותות ושיעורים' : tab.labelHe;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setFeedView(tab.id);
                      if (tab.id !== 'hot') setLocationScope('all');
                    }}
                    className={`h-8 px-3 rounded-full text-[12.5px] font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer ${
                      active
                        ? 'theme-accent-btn font-bold shadow-xs'
                        : 'bg-white/90 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-white/10 hover:border-[var(--theme-accent)]'
                    }`}
                  >
                    {tab.id === 'groups' && <Users className="w-3.5 h-3.5 shrink-0" />}
                    {tab.id === 'hot' && <Flame className="w-3.5 h-3.5 shrink-0" />}
                    <span>{dynamicLabel}</span>
                  </button>
                );
              })}

              {/* Values-Oriented Shidduchim / Dating Adaptive Tab */}
              {isTraditionalOrObservant && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={feedView === 'shidduchim'}
                  onClick={() => {
                    if (isObservantMode) {
                      setFeedView('shidduchim');
                    } else {
                      onSelectSubsite('dating');
                    }
                  }}
                  className={`h-8 px-3 rounded-full text-[12.5px] font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer ${
                    feedView === 'shidduchim'
                      ? 'theme-accent-btn font-bold shadow-xs'
                      : 'bg-white/90 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-white/10 hover:border-[var(--theme-accent)]'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span>{isObservantMode ? 'שידוכים / היכרויות' : 'היכרויות'}</span>
                </button>
              )}

              {/* Collapsible Public Discovery, FX Rates & Directory Toggle */}
              <button
                type="button"
                onClick={() => setDiscoveryPanelOpen((v) => !v)}
                aria-expanded={discoveryPanelOpen}
                className={`h-8 px-3 rounded-full text-[12.5px] font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 border cursor-pointer ${
                  discoveryPanelOpen
                    ? 'bg-[var(--theme-accent-soft)] dark:bg-emerald-500/20 border-[var(--theme-accent)]/35 text-[var(--theme-accent-text)] font-bold'
                    : 'bg-white/90 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-white/10 hover:border-[var(--theme-accent)]'
                }`}
              >
                <Compass className="w-3.5 h-3.5 shrink-0" />
                <span>גילוי ומט״ח</span>
              </button>

              {/* Compact Topics & Trending Tags Trigger */}
              <button
                type="button"
                onClick={() => {
                  setSortMenuOpen(false);
                  setTopicsMenuOpen((v) => !v);
                }}
                aria-expanded={topicsMenuOpen}
                className={`h-8 px-3 rounded-full text-[12.5px] font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 border cursor-pointer ${
                  topicsMenuOpen || selectedBestOfId !== 'all_best' || ['hub_banners', 'travel_nightlife', 'tech_radar'].includes(feedView)
                    ? 'bg-[var(--theme-accent-soft)] dark:bg-emerald-500/20 border-[var(--theme-accent)]/35 text-[var(--theme-accent-text)] font-bold'
                    : 'bg-white/90 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-white/10 hover:border-[var(--theme-accent)]'
                }`}
              >
                <Hash className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {selectedBestOfId !== 'all_best'
                    ? BEST_OF_CURATED_INTERESTS.find((b) => b.id === selectedBestOfId)?.labelHe || 'נושאים ותגיות'
                    : 'נושאים ותגיות'}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${topicsMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Inline Sort Mode Trigger */}
              {onChangeSortMode && (() => {
                const currentSort =
                  UNIFIED_SORT_MODES.find((m) => m.id === sortMode) || UNIFIED_SORT_MODES[0];
                const SORT_ICON_MAP: Record<UnifiedFeedSortMode, typeof Sparkles> = {
                  best: Sparkles,
                  hot: Flame,
                  trending: TrendingUp,
                  new: Clock,
                  top: Trophy,
                  rising: Zap,
                  friends: Users,
                };
                const CurrentSortIcon = SORT_ICON_MAP[currentSort.id];
                return (
                  <button
                    type="button"
                    onClick={() => {
                      setTopicsMenuOpen(false);
                      setSortMenuOpen((v) => !v);
                    }}
                    aria-expanded={sortMenuOpen}
                    className="h-8 px-3 rounded-full bg-white/95 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 text-[12.5px] font-semibold text-[var(--theme-accent-text)] inline-flex items-center gap-1 whitespace-nowrap shrink-0 hover:border-[var(--theme-accent)] transition-colors cursor-pointer"
                  >
                    <CurrentSortIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>מיין: {currentSort.shortHe}</span>
                    <ChevronDown
                      className={`w-3 h-3 opacity-80 shrink-0 transition-transform ${
                        sortMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                );
              })()}

              {!isSignedIn && (
                <button
                  type="button"
                  onClick={onRequireLogin}
                  className="h-8 px-3 rounded-full theme-gold-btn text-[12px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  כניסה מהירה
                </button>
              )}
            </div>

            {/* Unclipped Popovers (Sibling to overflow-x-auto strip) */}
            {topicsMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-10 z-40 w-[min(92vw,320px)] rounded-2xl bg-white/98 dark:bg-[#0c1b16]/98 border border-slate-200/90 dark:border-white/15 shadow-2xl backdrop-blur-md p-3 space-y-2.5"
              >
                {liveTrends.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      תגיות ומגמות עכשיו
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {liveTrends.slice(0, 6).map((trend) => {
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
                            onClick={() => {
                              emitLivingMemorySignal({
                                text: `${trend.tagHe} ${trend.headlineHe}`,
                                source: 'feed',
                              });
                              setTopicsMenuOpen(false);
                              onOpenElaboration?.('broker');
                            }}
                            title={trend.headlineHe}
                            className="h-7 px-2.5 rounded-lg bg-[#f4f6f1] dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 hover:border-[var(--theme-accent)] text-[11.5px] font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 max-w-full truncate"
                          >
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotTone}`} />
                            <span className="truncate">{trend.tagHe}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-1.5 pt-2 border-t border-slate-200/70 dark:border-white/10">
                  <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    סינון לפי תחום
                  </div>
                  <div className="flex flex-wrap gap-1">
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
                            setTopicsMenuOpen(false);
                          }}
                          className={`h-7 px-2.5 rounded-lg text-[11.5px] font-semibold transition-colors ${
                            active
                              ? 'theme-accent-btn font-bold'
                              : 'bg-[#f4f6f1] dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 hover:bg-[#e7ede4] dark:hover:bg-white/12'
                          }`}
                        >
                          {item.labelHe}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-2 border-t border-slate-200/70 dark:border-white/10 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      setFeedView('hub_banners');
                      setTopicsMenuOpen(false);
                    }}
                    className="h-7 px-2.5 rounded-lg bg-[#f4f6f1] dark:bg-white/[0.06] text-[11.5px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                  >
                    <LayoutGrid className="w-3 h-3" />
                    <span>כל המתחמים</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFeedView('travel_nightlife');
                      setTopicsMenuOpen(false);
                    }}
                    className="h-7 px-2.5 rounded-lg bg-[#f4f6f1] dark:bg-white/[0.06] text-[11.5px] font-semibold text-slate-700 dark:text-slate-200"
                  >
                    בילויים וחו״ל
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFeedView('tech_radar');
                      setTopicsMenuOpen(false);
                    }}
                    className="h-7 px-2.5 rounded-lg bg-[#f4f6f1] dark:bg-white/[0.06] text-[11.5px] font-semibold text-slate-700 dark:text-slate-200"
                  >
                    רדאר וטק
                  </button>
                </div>
              </div>
            )}

            {sortMenuOpen && onChangeSortMode && (() => {
              const SORT_ICON_MAP: Record<UnifiedFeedSortMode, typeof Sparkles> = {
                best: Sparkles,
                hot: Flame,
                trending: TrendingUp,
                new: Clock,
                top: Trophy,
                rising: Zap,
                friends: Users,
              };
              return (
                <div
                  role="menu"
                  aria-label="בחר אופן מיון לפיד"
                  className="absolute left-0 top-10 z-40 w-[236px] rounded-2xl bg-[#f4f8f2]/[0.98] dark:bg-[#0c1b16]/[0.98] border border-slate-200/90 dark:border-white/15 shadow-2xl backdrop-blur-md p-1.5 space-y-0.5"
                >
                  {UNIFIED_SORT_MODES.map((m) => {
                    const Icon = SORT_ICON_MAP[m.id];
                    const active = m.id === sortMode;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={active}
                        onClick={() => {
                          onChangeSortMode(m.id);
                          setSortMenuOpen(false);
                        }}
                        className={`w-full px-2.5 py-2 rounded-xl text-right flex items-start gap-2 transition-colors ${
                          active
                            ? 'bg-emerald-500/20 text-[var(--theme-accent-text)] font-bold'
                            : 'text-slate-800 dark:text-[#eef5ee] hover:bg-black/5 dark:hover:bg-white/10'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--theme-accent-text)]" />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold leading-tight">{m.labelHe}</div>
                          <div className="text-[10.5px] text-slate-500 dark:text-slate-300/80 leading-snug mt-0.5">
                            {m.descHe}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          {/* 2A. MOBILE ULTRA-SLIM 1-LINE COMPOSER TRIGGER (So Hot Rooms & First Post Start Near the Top) */}
          <div className="sm:hidden flex items-center gap-2 h-10 px-2.5 rounded-full bg-white/95 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10">
            <UserAvatar
              src={profile?.avatarUrl || ''}
              name={profile?.displayName || 'אורח'}
              size="xs"
            />
            <button
              type="button"
              onClick={onOpenNewPost}
              className="flex-1 min-w-0 text-right text-[13px] font-normal text-slate-500 dark:text-slate-400 truncate cursor-pointer"
            >
              {`על מה את/ה חושב/ת${profile?.displayName ? `, ${profile.displayName}` : ''}?`}
            </button>
            <button
              type="button"
              onClick={() => (onOpenQuickPost ? onOpenQuickPost('photo') : onOpenNewPost())}
              aria-label="הוסף תמונה או פוסט מהיר"
              className="w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-[var(--theme-accent-text)] shrink-0"
            >
              <ImageIcon className="w-4 h-4" />
            </button>
          </div>

          {/* 2B. DESKTOP COMPACT SINGLE-ROW COMPOSER */}
          <div
            data-bird-perch="composer"
            className="hidden sm:block rounded-2xl bg-white dark:bg-[var(--portal-surface)] border border-[var(--portal-border)] shadow-xs px-2.5 py-2 space-y-2"
          >
            <div className="flex items-center gap-2">
              <UserAvatar
                src={profile?.avatarUrl || ''}
                name={profile?.displayName || 'אורח'}
                size="sm"
              />
              <input
                type="text"
                readOnly
                onFocus={() => setComposerExpanded(true)}
                onClick={() => setComposerExpanded(true)}
                placeholder={`על מה את/ה חושב/ת${profile?.displayName ? `, ${profile.displayName}` : ''}?`}
                aria-label="על מה את/ה חושב/ת?"
                className="flex-1 min-w-0 h-8.5 px-3.5 rounded-full bg-[#f2f4ef] dark:bg-[var(--theme-accent-soft)] hover:bg-[#e8ede6] dark:hover:bg-[#18332a] text-right text-[13px] text-slate-700 dark:text-slate-200 placeholder:text-slate-500 dark:placeholder:text-slate-400 outline-none cursor-pointer transition-colors"
              />
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => (onOpenQuickPost ? onOpenQuickPost('photo') : onOpenNewPost())}
                  title="הוסף תמונה"
                  aria-label="הוסף תמונה"
                  className="w-8 h-8 rounded-lg hover:bg-[#f2f4ef] dark:hover:bg-[var(--theme-accent-soft)] flex items-center justify-center text-[var(--theme-accent-text)] transition-colors"
                >
                  <ImageIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => (onOpenQuickPost ? onOpenQuickPost('video') : onOpenNewPost())}
                  title="הוסף וידאו"
                  aria-label="הוסף וידאו"
                  className="w-8 h-8 rounded-lg hover:bg-[#f2f4ef] dark:hover:bg-[var(--theme-accent-soft)] flex items-center justify-center text-rose-600 dark:text-rose-400 transition-colors"
                >
                  <Video className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => (onOpenQuickPost ? onOpenQuickPost('meme') : onOpenNewPost())}
                  title="הוסף מם"
                  aria-label="הוסף מם"
                  className="w-8 h-8 rounded-lg hover:bg-[#f2f4ef] dark:hover:bg-[var(--theme-accent-soft)] flex items-center justify-center text-amber-600 dark:text-amber-400 transition-colors"
                >
                  <Smile className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => (onOpenQuickPost ? onOpenQuickPost('music') : onOpenMusicDock?.())}
                  title="שתף מוזיקה"
                  aria-label="שתף מוזיקה"
                  className="w-8 h-8 rounded-lg hover:bg-[#f2f4ef] dark:hover:bg-[var(--theme-accent-soft)] flex items-center justify-center text-[#c79236] dark:text-[#e2b35b] transition-colors"
                >
                  <Music2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => (onOpenQuickPost ? onOpenQuickPost('question') : onOpenNewPost())}
                  title="שאלה / סקר"
                  aria-label="שאלה / סקר"
                  className="w-8 h-8 rounded-lg hover:bg-[#f2f4ef] dark:hover:bg-[var(--theme-accent-soft)] flex items-center justify-center text-sky-600 dark:text-sky-400 transition-colors"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>
              </div>
            </div>

            {composerExpanded && (
              <div className="pt-2 border-t border-[#ecefe8] dark:border-[#193028] space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1 flex-wrap">
                    <button
                      type="button"
                      onClick={() => (onOpenQuickPost ? onOpenQuickPost('photo') : onOpenNewPost())}
                      className="h-7 px-2.5 rounded-lg hover:bg-[#f2f4ef] dark:hover:bg-[var(--theme-accent-soft)] inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-[var(--theme-accent-text)]" />
                      <span>תמונה</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => (onOpenQuickPost ? onOpenQuickPost('video') : onOpenNewPost())}
                      className="h-7 px-2.5 rounded-lg hover:bg-[#f2f4ef] dark:hover:bg-[var(--theme-accent-soft)] inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <Video className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                      <span>וידאו</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => (onOpenQuickPost ? onOpenQuickPost('meme') : onOpenNewPost())}
                      className="h-7 px-2.5 rounded-lg hover:bg-[#f2f4ef] dark:hover:bg-[var(--theme-accent-soft)] inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <Smile className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>מם</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => (onOpenQuickPost ? onOpenQuickPost('music') : onOpenMusicDock?.())}
                      className="h-7 px-2.5 rounded-lg hover:bg-[#f2f4ef] dark:hover:bg-[var(--theme-accent-soft)] inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <Music2 className="w-3.5 h-3.5 text-[#c79236] dark:text-[#e2b35b]" />
                      <span>מוזיקה</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => (onOpenQuickPost ? onOpenQuickPost('question') : onOpenNewPost())}
                      className="h-7 px-2.5 rounded-lg hover:bg-[#f2f4ef] dark:hover:bg-[var(--theme-accent-soft)] inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <HelpCircle className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      <span>שאלה / סקר</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setComposerExpanded(false)}
                      className="h-7 px-2 rounded-lg text-[11px] font-medium text-slate-500 hover:bg-black/5 dark:hover:bg-white/10"
                    >
                      כווץ
                    </button>
                    <button
                      type="button"
                      onClick={onOpenNewPost}
                      className="h-7 px-3 rounded-lg theme-accent-btn text-[11px] font-bold"
                    >
                      פתח פוסט מלא
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-[#ecefe8]/70 dark:border-[#193028]/70">
                  <span className="text-[10.5px] font-bold text-slate-400 dark:text-slate-500">
                    פוסט מהיר:
                  </span>
                  {SOLDIER_QUICK_POST_PROMPTS.map((prompt) => (
                    <button
                      key={prompt.id}
                      type="button"
                      onClick={() => {
                        trackSideFeedClick(prompt.priorityKey);
                        if (onOpenQuickPost) {
                          onOpenQuickPost('default', {
                            subsite: prompt.subsite,
                            title: prompt.titlePrefill,
                            body: prompt.bodyPrefill,
                          });
                        } else {
                          onOpenNewPost();
                        }
                      }}
                      className="h-6.5 px-2.5 rounded-lg bg-[#f2f5f0] dark:bg-[#12261f] hover:bg-emerald-100/80 dark:hover:bg-emerald-950/60 border border-[#dfe6dc] dark:border-[#1d392f] text-[11px] font-bold text-[var(--theme-accent-text)] transition-colors"
                    >
                      {prompt.labelHe}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 2C. Mobile Floating "+" Quick-Post Thumb Action */}
          <button
            type="button"
            onClick={onOpenNewPost}
            aria-label="פרסם פוסט חדש"
            title="פרסם פוסט חדש"
            className="sm:hidden fixed bottom-[76px] left-4 z-30 w-12 h-12 rounded-full theme-accent-btn shadow-[0_8px_24px_rgba(0,0,0,0.45)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
          >
            <Plus className="w-6 h-6" />
          </button>

          {/* 4.0 SPACIOUS 2-COLUMN GROUPS / HEVRUTA DIRECTORY */}
          {feedView === 'groups' ? (
            <div className="space-y-4">
              {isObservantMode && (
                <div className="space-y-3 rounded-2xl bg-gradient-to-l from-amber-50/90 via-white/95 to-emerald-50/85 dark:from-[#1b2218]/95 dark:via-[var(--portal-surface)]/95 dark:to-[#0f241d]/95 border border-amber-300/60 dark:border-amber-700/40 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-950 dark:text-white">
                        חברותות ושיעורים · קהילת הלימוד
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        מסלולי לימוד מותאמים (גברים, נשים, משפחות) בגמרא, הלכה, פרשת השבוע ומוסר
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(['הכל', 'גברים בלבד', 'נשים בלבד', 'משפחות וקהילה'] as const).map((track) => (
                        <button
                          key={track}
                          type="button"
                          onClick={() => setHevrutaTrackFilter(track)}
                          className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors ${
                            hevrutaTrackFilter === track
                              ? 'theme-accent-btn'
                              : 'bg-white/85 dark:bg-[#112620] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[var(--portal-border)]'
                          }`}
                        >
                          {track}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {HEVRUTA_STUDY_GROUPS.filter(
                      (g) => hevrutaTrackFilter === 'הכל' || g.genderTrack === hevrutaTrackFilter,
                    ).map((hev) => {
                      const joined = joinedGroupIds.includes(hev.id);
                      return (
                        <article
                          key={hev.id}
                          className="rounded-xl bg-white/95 dark:bg-[#0c1d17] border border-amber-200/70 dark:border-[var(--portal-border)] p-3.5 flex flex-col justify-between gap-2.5"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-[10.5px]">
                              <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-900 dark:text-amber-200 font-bold">
                                {hev.genderTrack}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-[var(--theme-accent-soft)] text-[var(--theme-accent-text)] font-bold">
                                #{hev.topicTag}
                              </span>
                            </div>
                            <h3 className="text-sm font-extrabold text-slate-950 dark:text-white leading-snug">
                              {hev.titleHe}
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-slate-300">{hev.descHe}</p>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {hev.scheduleHe} · {hev.locationOrZoomHe} · {hev.membersCount} לומדים
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleJoinGroup(hev.id)}
                            className={`h-8 px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors ${
                              joined
                                ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-text)]'
                                : 'theme-accent-btn'
                            }`}
                          >
                            {joined && <Check className="w-3.5 h-3.5" />}
                            <span>{joined ? 'רשום/ה לחברותא' : 'הצטרף לשיעור / חברותא'}</span>
                          </button>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="rounded-2xl bg-white dark:bg-[var(--portal-surface)] border border-[var(--portal-border)] p-4 flex items-center justify-between gap-3">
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
                {prioritizedCommunityGroups.map((grp) => {
                  const isJoined = joinedGroupIds.includes(grp.id);
                  return (
                    <article
                      key={grp.id}
                      className="rounded-2xl bg-white dark:bg-[var(--portal-surface)] border border-[var(--portal-border)] p-4 shadow-xs flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start gap-3">
                          <img
                            src={grp.image}
                            alt={`${grp.titleHe} — ${grp.categoryHe} | chatfxp community group`}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[var(--portal-border)]"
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
                          <span className="font-bold text-[var(--theme-accent-text)]">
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
                          onClick={() => {
                            trackSideFeedClick(grp.targetSubsite);
                            toggleJoinGroup(grp.id);
                          }}
                          className={`flex-1 h-9 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                            isJoined
                              ? 'bg-[var(--theme-accent-soft)] dark:bg-[var(--theme-accent-soft)] text-slate-800 dark:text-slate-100 hover:bg-[#e3eae1]'
                              : 'theme-accent-btn'
                          }`}
                        >
                          {isJoined && <Check className="w-3.5 h-3.5 text-[var(--theme-accent-text)]" />}
                          <span>{isJoined ? 'חבר/ה בקבוצה' : 'הצטרף לקבוצה'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            trackSideFeedClick(grp.targetSubsite);
                            if (grp.zoneId && onLaunchTravelGroup) {
                              onLaunchTravelGroup(grp.zoneId, grp.titleHe);
                            } else {
                              onSelectSubsite(grp.targetSubsite);
                            }
                          }}
                          className="h-9 px-3.5 rounded-xl bg-[var(--theme-accent-soft)] text-[var(--theme-accent-text)] hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-xs font-bold whitespace-nowrap transition-colors"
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
                    className="group relative rounded-2xl overflow-hidden text-right border border-[var(--portal-border)] hover:border-[var(--theme-accent)] bg-[#071310] shadow-xs hover:shadow-lg transition-all duration-200 aspect-[16/10] flex flex-col justify-end"
                  >
                    <img
                      src={banner.image}
                      alt={`${banner.titleHe} — ${banner.taglineHe} | chatfxp hub`}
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
          ) : feedView === 'shidduchim' ? (
            /* 4A. VALUES-ORIENTED SHIDDUCHIM & MARRIAGE-MINDED INTRODUCTIONS */
            <div className="space-y-4">
              <div className="rounded-2xl bg-gradient-to-l from-amber-50/95 via-white/95 to-emerald-50/90 dark:from-[#1f1e15]/95 dark:via-[var(--portal-surface)]/95 dark:to-[#0f241d]/95 border border-amber-300/60 dark:border-amber-700/40 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-950 dark:text-white">
                    שידוכים והיכרויות ממוקדות ערכים · בניית בית נאמן
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    פרופילים מכבדים עם השקפה, נוסח תפילה וערכי משפחה — והיכרות מסודרת דרך שדכן או חבר קרוב (ללא החלקות שטחיות).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectSubsite('dating')}
                  className="h-8 px-3 rounded-xl bg-white dark:bg-[#112620] border border-slate-200 dark:border-[var(--portal-border)] text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  למתחם ההיכרויות המלא ←
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {SHIDDUCH_PROFILES.map((cand) => {
                  const requested = requestedShidduchIds.includes(cand.id);
                  return (
                    <article
                      key={cand.id}
                      className="rounded-2xl bg-white dark:bg-[var(--portal-surface)] border border-[var(--portal-border)] p-4 shadow-xs flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-3">
                          <UserAvatar src={cand.avatarUrl} name={cand.displayName} size="md" />
                          <div className="min-w-0">
                            <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
                              {cand.displayName}, {cand.age} · {cand.city}
                            </h3>
                            <div className="text-[11px] text-amber-800 dark:text-amber-300 font-bold">
                              {cand.hashkafaHe} · נוסח {cand.nusach}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {cand.occupationHe}
                            </div>
                          </div>
                        </div>

                        <div className="rounded-xl bg-[#f7f8f4] dark:bg-[#10241d] p-2.5 space-y-1 text-xs">
                          <div className="text-slate-800 dark:text-slate-100">
                            <strong className="text-[var(--theme-accent-text)]">ערכי משפחה:</strong>{' '}
                            {cand.familyValuesHe}
                          </div>
                          <div className="text-slate-700 dark:text-slate-200">
                            <strong className="text-amber-700 dark:text-amber-300">מחפש/ת:</strong>{' '}
                            {cand.seekingHe}
                          </div>
                        </div>

                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          איש קשר / ממליץ: <strong className="text-slate-700 dark:text-slate-200">{cand.shadchanNameHe}</strong>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setRequestedShidduchIds((prev) =>
                            prev.includes(cand.id) ? prev : [...prev, cand.id],
                          );
                          onNotify?.(`בקשת היכרות מכבדת הועברה אל ${cand.shadchanNameHe}`);
                        }}
                        className={`h-9 px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors ${
                          requested
                            ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-text)] border border-emerald-500/35'
                            : 'theme-accent-btn'
                        }`}
                      >
                        {requested ? <Check className="w-3.5 h-3.5" /> : <Heart className="w-3.5 h-3.5" />}
                        <span>{requested ? 'בקשת היכרות נשלחה לשדכן' : 'היכרות דרך שדכן / חבר קרוב'}</span>
                      </button>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : (
            /* 4B. INSTANT-SCROLL ENTERTAINMENT FEED STREAM */
            <div className="space-y-3">
              {/* Calm Shabbat Quiet Mode Banner + Daily Pasuk & AI Rabbi Card (Traditional / Observant Modes) */}
              {isTraditionalOrObservant && (
                <>
                  {onToggleShabbatQuietMode && (
                    <ShabbatQuietBanner
                      shabbatQuietMode={shabbatQuietMode}
                      onToggleQuietMode={onToggleShabbatQuietMode}
                      cityName={detectedCity || 'ישראל'}
                    />
                  )}
                  <DailyPasukAndRabbiCard
                    compact
                    onOpenSiddur={onOpenSpirituality}
                    onNotify={onNotify}
                  />
                </>
              )}

              {/* Tucked Discovery / FX / RSS / Directory Panel (Collapsed by default so Live Feed starts immediately) */}
              {discoveryPanelOpen && (
                <ZeroFriendsDashboard
                  defaultExpanded
                  detectedCity={detectedCity}
                  refreshIntervalSec={liveRefreshIntervalSec}
                  liveRefreshPaused={liveRefreshPaused}
                  realFriendsCount={realFriendsCount}
                  communityMembers={communityMembers}
                  dealsOffers={dealsOffers}
                  onClickAffiliateOffer={onClickAffiliateOffer}
                  onStartDirectChat={onStartDirectChat}
                  onOpenProfilePeek={onOpenProfilePeek}
                  onChangeRefreshInterval={(sec) => onChangeLiveRefreshInterval?.(sec)}
                  onTogglePauseRefresh={() => onToggleLiveRefreshPaused?.()}
                  onSelectSubsite={onSelectSubsite}
                  onOpenReelsVideo={onOpenReelsVideo}
                  onOpenInviteFriends={onOpenInviteFriends}
                  onNotify={onNotify}
                />
              )}

              {/* Featured Hebrew Hot Rooms Strip */}
              {feedView === 'open_feed' && (
                <FeaturedHotRoomsStrip
                  onSelectRoom={(room: FeaturedHotRoom) => {
                    if (onOpenRoomHub) {
                      onOpenRoomHub(room, { tab: 'video' });
                    } else if (onOpenQuickPost) {
                      onOpenQuickPost('default', {
                        subsite: room.targetSubsite,
                        title: room.promptTitleHe,
                        body: room.promptBodyHe,
                      });
                    } else {
                      onSelectSubsite(room.targetSubsite);
                    }
                  }}
                />
              )}

              {/* Real Multi-Source Fetched Live Stream (Israeli RSS, Hebrew Wikipedia, Space & Science, Hacker News, World & Markets) */}
              {feedView === 'open_feed' && locationScope === 'all' && (
                <MultiSourceLiveFeed
                  communityPostsCount={feedPosts.length}
                  userLocale={userLocale}
                  userTimeZone={userTimeZone}
                  currentUserName={profile?.displayName || 'אורח/ת'}
                  currentUserAvatar={profile?.avatarUrl || ''}
                  activeCategory={liveFeedCategory}
                  onChangeCategory={setLiveFeedCategory}
                  onStartDiscussion={(item) => {
                    if (onOpenRoomHub) {
                      const matchedRoom = findHotRoomByIdOrTitle(item.sourceLabelHe);
                      const ytMatch = item.url?.match(
                        /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
                      );
                      onOpenRoomHub(matchedRoom, {
                        tab: ytMatch ? 'video' : 'chat',
                        title: item.title,
                        body: item.summary,
                        mediaUrl: item.url || undefined,
                        videoOverride: ytMatch
                          ? {
                              youtubeId: ytMatch[1],
                              titleHe: item.title,
                              channelHe: item.sourceLabelHe,
                              watchUrl: item.url,
                            }
                          : undefined,
                      });
                    } else if (onOpenQuickPost) {
                      onOpenQuickPost('default', {
                        subsite: 'forum',
                        title: item.title,
                        body: item.url ? `${item.summary}\n\nמקור: ${item.url}` : item.summary,
                      });
                    } else {
                      onOpenNewPost();
                    }
                  }}
                />
              )}

              {/* Real Community Posts (Shown on the "קהילה" tab or dedicated filtered views — zero fake affiliate drops or stock filler) */}
              {(feedView !== 'open_feed' || locationScope !== 'all' || liveFeedCategory === 'community') &&
                feedPosts.map((post, postIdx) => {
                  const nuggetAfterPost = dailyNuggets.getNuggetAfterIndex(postIdx, {
                    firstAfterIndex: 2,
                    everyN: 5,
                  });
                  const nuggetNode = nuggetAfterPost ? (
                    <DailyNuggetCard
                      key={`community-nugget-${nuggetAfterPost.id}`}
                      item={nuggetAfterPost}
                      liked={Boolean(dailyNuggets.state.likedIds[nuggetAfterPost.id])}
                      saved={Boolean(dailyNuggets.state.savedIds[nuggetAfterPost.id])}
                      vote={dailyNuggets.state.votes[nuggetAfterPost.id]}
                      quizResult={dailyNuggets.state.quizResults[nuggetAfterPost.id]}
                      pollChoice={dailyNuggets.state.pollVotes[nuggetAfterPost.id]}
                      challengeAccepted={Boolean(
                        dailyNuggets.state.acceptedChallenges[nuggetAfterPost.id],
                      )}
                      canShowAnother={dailyNuggets.getPoolCount(nuggetAfterPost.category) > 1}
                      onToggleLike={dailyNuggets.toggleLike}
                      onToggleSave={dailyNuggets.toggleSave}
                      onVote={dailyNuggets.voteReaction}
                      onAnswerQuiz={dailyNuggets.answerQuiz}
                      onVotePoll={dailyNuggets.votePoll}
                      onToggleChallenge={dailyNuggets.toggleChallengeAccepted}
                      onShowAnother={dailyNuggets.showAnotherInCategory}
                      onDismiss={dailyNuggets.dismissCategoryForToday}
                    />
                  ) : null;

                  if (post.isAnonymous || post.subsite === 'ask') {
                    return (
                      <Fragment key={post.id}>
                        <AnonymousConfessionCard
                          post={post}
                          onOpenPost={onOpenPost}
                          onSharePost={onSharePost}
                          onReportPost={onReportPost}
                        />
                        {nuggetNode}
                      </Fragment>
                    );
                  }

                  const hubCfg = SUBSITES.find((s) => s.id === post.subsite);
                  const isLiked = likedPostIds?.has(post.id) ?? false;
                  const cleanAuthorName = sanitizePublicText(post.authorName) || 'חבר/ת קהילה';
                  const cleanPostTitle = sanitizePublicText(post.title);
                  const displayPhoto = post.imageUrl || undefined;

                  return (
                    <Fragment key={post.id}>
                    <article
                      ref={(el) =>
                        observePostInView(el, {
                          postId: post.id,
                          title: cleanPostTitle,
                          subsite: post.subsite,
                          authorName: cleanAuthorName,
                        })
                      }
                      className="rounded-2xl bg-white/95 dark:bg-[var(--portal-surface)]/95 border border-slate-200/90 dark:border-white/10 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.10)] overflow-hidden"
                    >
                      {/* Post Author & Hub Header (Airy RTL Spacing, Zero Avatar/Headline Overlap) */}
                      <div className="ps-4 pe-4 pt-3.5 pb-2 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <div className="shrink-0 pt-0.5">
                            <UserAvatar
                              src={post.authorAvatar || ''}
                              name={cleanAuthorName}
                              size="sm"
                            />
                          </div>
                          <div className="min-w-0 flex-1 text-right">
                            <div className="text-xs sm:text-[13px] text-slate-900 dark:text-white leading-snug break-words">
                              <span className="font-bold">{cleanAuthorName}</span>{' '}
                              <span className="text-slate-500 dark:text-slate-400">במתחם</span>{' '}
                              <button
                                type="button"
                                onClick={() => onSelectSubsite(post.subsite)}
                                className="font-bold hover:underline cursor-pointer"
                                style={{ color: 'var(--theme-accent-text)' }}
                              >
                                {hubCfg?.shortLabelHe || post.category}
                              </button>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-0.5">
                              <span>{formatHebrewTimeAgo(post.createdAt, { locale: userLocale, timeZone: userTimeZone })}</span>
                              <span aria-hidden="true">·</span>
                              <span>{post.city || detectedCity}</span>
                              <span aria-hidden="true">·</span>
                              <Globe className="w-3 h-3 inline opacity-75 shrink-0" />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {onReportPost && (
                            <button
                              type="button"
                              onClick={() => onReportPost(post)}
                              title="דווח או חסום פוסט"
                              aria-label="דווח או חסום פוסט"
                              className="h-7 w-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Flag className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectSubsite(post.subsite)}
                            style={{ color: 'var(--theme-accent-text)' }}
                            className="h-7 px-2 rounded-lg text-[11px] font-bold hover:bg-black/[0.04] dark:hover:bg-white/[0.06] whitespace-nowrap transition-colors cursor-pointer"
                          >
                            למתחם ←
                          </button>
                        </div>
                      </div>

                      {/* Post Title & Prose */}
                      <div className="ps-4 pe-4 pb-3 space-y-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenPost(post)}
                          className="block text-right w-full group cursor-pointer"
                        >
                          <h3 className="font-display text-[15.5px] sm:text-[17px] font-extrabold text-slate-950 dark:text-white group-hover:text-[var(--theme-accent-text)] leading-snug break-words transition-colors">
                            {cleanPostTitle}
                          </h3>
                        </button>
                        <p className="text-[13px] sm:text-[13.5px] text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2 break-words">
                          {sanitizePublicText(post.body)}
                        </p>
                      </div>

                      {/* Real User Photography / Media Only */}
                      {displayPhoto && (
                        <button
                          type="button"
                          onClick={() => onOpenPost(post)}
                          className="block w-full bg-[#071310] overflow-hidden"
                        >
                          <img
                            src={displayPhoto}
                            alt={`${post.title} — תמונת פוסט בקהילת chatfxp`}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full max-h-[260px] object-cover hover:scale-[1.01] transition-transform duration-300"
                          />
                        </button>
                      )}

                      {/* Reactions, Inline Nested Comments, Share & Bookmark Row */}
                      <PostReactionBar
                        post={post}
                        isLikedFallback={isLiked}
                        currentUserProfile={profile}
                        onLikePost={onLikePost}
                        onOpenPost={onOpenPost}
                        onSharePost={onSharePost}
                        onOpenProfilePeek={onOpenProfilePeek}
                        onCommentAdded={() => onStoryReactionXp?.('תגובה חדשה בקהילה! (+5 XP)')}
                      />
                    </article>
                    {nuggetNode}
                    </Fragment>
                  );
                })}

              {(feedView !== 'open_feed' || locationScope !== 'all' || liveFeedCategory === 'community') &&
                feedPosts.length === 0 && (
                  <div className="rounded-2xl bg-white dark:bg-[var(--portal-surface)] border border-[var(--portal-border)] p-6 text-center space-y-2">
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      עדיין אין פוסטים של הקהילה בסינון הזה
                    </p>
                    <button
                      type="button"
                      onClick={onOpenNewPost}
                      className="h-9 px-4 rounded-xl theme-accent-btn text-xs font-extrabold inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      <span>פתח פוסט חדש עכשיו</span>
                    </button>
                  </div>
                )}

              {/* Quick Explore All Banners CTA at Bottom of Feed */}
              <button
                type="button"
                onClick={() => setFeedView('hub_banners')}
                className="w-full py-3 rounded-2xl bg-white dark:bg-[var(--portal-surface)] border border-[var(--portal-border)] hover:border-[var(--theme-accent)] text-xs font-bold text-[var(--theme-accent-text)] inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Compass className="w-4 h-4" />
                <span>צפה בכל 19 מתחמי הפורטל בבאנרים</span>
              </button>
            </div>
          )}
        </section>

        {/* ── LEFT STICKY FROSTED-GLASS RAIL (Online Friends First · Compact Channels · Collapsible Passport) ── */}
        <aside
          aria-label="עולם ואנשי קשר מחוברים"
          className="hidden xl:flex flex-col w-[236px] 2xl:w-[248px] max-w-[248px] shrink-0 sticky top-[56px] max-h-[calc(100dvh-112px)] overflow-y-auto no-scrollbar p-2.5 space-y-2.5 rounded-2xl bg-white/80 dark:bg-[#071813]/85 border border-white/55 dark:border-emerald-200/18 shadow-lg"
        >
          {/* 1. TOP PRIORITY: "מחוברים עכשיו" (Online Friends) — always clearly visible above bottom dock */}
          <div className="rounded-2xl bg-white/75 dark:bg-emerald-950/35 border border-emerald-950/10 dark:border-emerald-300/15 p-2 space-y-1.5 shadow-sm">
            <div className="px-1 flex items-center justify-between gap-2">
              <span className="text-[12px] font-extrabold text-slate-900 dark:text-emerald-50 inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.95)] shrink-0"
                />
                <span>{isObservantMode ? 'חברים מחוברים' : 'מחוברים עכשיו'}</span>
                {onlineContacts.length > 0 && (
                  <span className="text-[10.5px] font-semibold text-[var(--theme-accent-text)] tabular-nums">
                    ({onlineContacts.length})
                  </span>
                )}
              </span>
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onJoinVideoCall?.()}
                  title="שיחת וידאו בחדר"
                  aria-label="שיחת וידאו בחדר"
                  className="w-6.5 h-6.5 rounded-lg hover:bg-[var(--theme-accent-soft)] flex items-center justify-center text-slate-500 dark:text-slate-300 hover:text-[var(--theme-accent-text)] transition-colors"
                >
                  <Video className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenChat?.()}
                  title="פתח את חלונית הצ׳אט החי"
                  aria-label="פתח צ׳אט חי"
                  className="w-6.5 h-6.5 rounded-lg hover:bg-[var(--theme-accent-soft)] flex items-center justify-center text-slate-500 dark:text-slate-300 hover:text-[var(--theme-accent-text)] transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {isObservantMode && (
              <div className="px-0.5 flex flex-wrap gap-1">
                {(['הכל', 'ישיבה', 'שכונה', 'חוגי לימוד'] as const).map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setObservantContactFilter(chip)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors ${
                      observantContactFilter === chip
                        ? 'theme-accent-btn'
                        : 'bg-white/80 dark:bg-[#11241e] text-slate-600 dark:text-slate-300 border border-[var(--portal-border)]'
                    }`}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}

            {onlineContacts.length > 0 ? (
              <div className="space-y-0.5 max-h-[270px] overflow-y-auto no-scrollbar pr-0.5">
                {onlineContacts
                  .filter((_, idx) =>
                    !isObservantMode ||
                    observantContactFilter === 'הכל' ||
                    (observantContactFilter === 'ישיבה' && idx % 3 === 0) ||
                    (observantContactFilter === 'שכונה' && idx % 3 === 1) ||
                    (observantContactFilter === 'חוגי לימוד' && idx % 3 === 2),
                  )
                  .map(({ member, statusHe }) => {
                    const cleanName = sanitizePublicText(member.displayName) || 'חבר/ת קהילה';
                    return (
                      <div
                        key={member.uid}
                        className="px-1.5 py-1 rounded-xl hover:bg-[var(--theme-accent-soft)] dark:hover:bg-emerald-400/12 flex items-center gap-1.5 transition-colors group"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (onOpenProfilePeek) {
                              onOpenProfilePeek(member);
                            } else if (onStartDirectChat) {
                              onStartDirectChat(member.uid, cleanName);
                            } else {
                              onOpenChat?.();
                            }
                          }}
                          title={`הצג כרטיס פרופיל של ${cleanName}`}
                          className="flex items-center gap-2 min-w-0 flex-1 text-right py-0.5"
                        >
                          <div className="relative shrink-0">
                            <UserAvatar
                              src={member.avatarUrl}
                              name={cleanName}
                              size="sm"
                            />
                            <span
                              aria-label="מחובר/ת"
                              className="w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-white dark:border-[#071813] shadow-[0_0_8px_rgba(52,211,153,0.95)] absolute -bottom-0.5 -left-0.5"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[12px] font-semibold text-slate-900 dark:text-white truncate leading-tight">
                              {cleanName}
                            </div>
                            <div className="text-[10px] text-emerald-700/90 dark:text-emerald-300/85 truncate leading-tight mt-0.5">
                              {statusHe}
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const treat: 'coffee' | 'mango' =
                              member.uid.charCodeAt(member.uid.length - 1) % 2 === 0 ? 'coffee' : 'mango';
                            const treatMsg = buildPetTreatMessage(loadSavedPetChoice(), treat);
                            emitPetHappyHop();
                            if (onStartDirectChat) {
                              onStartDirectChat(member.uid, cleanName, treatMsg);
                            } else {
                              onOpenChat?.();
                            }
                          }}
                          title={`שלח את החבר שלך עם ${
                            member.uid.charCodeAt(member.uid.length - 1) % 2 === 0 ? 'קפה' : 'מנגו'
                          } ל${cleanName}`}
                          aria-label={`שלח פינוק ל${cleanName}`}
                          className="w-6.5 h-6.5 rounded-lg bg-amber-500/12 hover:bg-amber-500/25 text-xs flex items-center justify-center shrink-0 transition-transform active:scale-90"
                        >
                          <span aria-hidden="true">
                            {member.uid.charCodeAt(member.uid.length - 1) % 2 === 0 ? '☕' : '🥭'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (onStartDirectChat) {
                              onStartDirectChat(member.uid, cleanName);
                            } else {
                              onOpenChat?.();
                            }
                          }}
                          title={`פתח צ׳אט מהיר עם ${cleanName}`}
                          aria-label={`צ׳אט מהיר עם ${cleanName}`}
                          className="w-6.5 h-6.5 rounded-lg opacity-85 group-hover:opacity-100 hover:bg-[var(--theme-accent-soft)] text-[var(--theme-accent-text)] flex items-center justify-center shrink-0 transition-all"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <div className="px-2 py-2.5 text-[11px] text-slate-500 dark:text-slate-400 text-center">
                מחפשים חברים מחוברים בסביבה...
              </div>
            )}

            {onOpenInviteFriends && (
              <button
                type="button"
                onClick={onOpenInviteFriends}
                className="w-full h-7.5 rounded-xl bg-[var(--theme-accent-soft)] hover:brightness-95 text-[var(--theme-accent-text)] text-[11px] font-bold transition-colors"
              >
                + הזמן חברים אישיים לצ׳אט
              </button>
            )}
          </div>

          {/* 2. COMPACT RECOMMENDED CHANNELS (Trimmed to 3 rows + "הצג עוד") */}
          {isColdStartZeroFriends && prioritizedPublicChannels.length > 0 && (
            <div className="space-y-1.5 pt-1 border-t border-[var(--portal-border)]/80 dark:border-[var(--portal-border)]">
              <div className="px-1 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  ערוצי קהילה פתוחים ומומלצים
                </span>
                <span className="text-[10px] text-slate-400 tabular-nums">
                  {prioritizedPublicChannels.length}
                </span>
              </div>

              <div className="space-y-1">
                {(showAllPublicChannels
                  ? prioritizedPublicChannels
                  : prioritizedPublicChannels.slice(0, 3)
                ).map((ch) => {
                  const joined = joinedChannelIds.includes(ch.id);
                  return (
                    <div
                      key={ch.id}
                      className="px-2 py-1.5 rounded-xl bg-white/75 dark:bg-[var(--portal-surface)]/80 border border-[var(--portal-border)]/80 flex items-center justify-between gap-1.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          trackSideFeedClick(ch.subsiteTarget);
                          trackSideFeedClick(ch.id);
                          onSelectSubsite(ch.subsiteTarget as SubsiteId);
                        }}
                        className="min-w-0 flex-1 text-right"
                      >
                        <div className="text-[11.5px] font-bold text-slate-900 dark:text-slate-100 truncate">
                          {ch.titleHe}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {ch.membersLabelHe}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          trackSideFeedClick(ch.subsiteTarget);
                          toggleJoinChannel(ch.id, ch.titleHe);
                        }}
                        className={`h-6 px-2 rounded-lg text-[10px] font-extrabold shrink-0 transition-colors ${
                          joined
                            ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent-text)]'
                            : 'theme-accent-btn'
                        }`}
                      >
                        {joined ? 'מחובר' : 'הצטרף'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {prioritizedPublicChannels.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowAllPublicChannels((v) => !v)}
                  className="w-full h-7 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] hover:bg-[var(--theme-accent-soft)] text-[11px] font-bold text-[var(--theme-accent-text)] inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <span>
                    {showAllPublicChannels
                      ? 'הצג פחות'
                      : `הצג עוד (${prioritizedPublicChannels.length - 3})`}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      showAllPublicChannels ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              )}
            </div>
          )}

          {/* 3. COLLAPSED 1-LINE GLOBAL PASSPORT & EVENTS HEADER */}
          <div className="pt-1 border-t border-[var(--portal-border)]/80 dark:border-[var(--portal-border)] space-y-2">
            <button
              type="button"
              onClick={() => setPassportExpanded((v) => !v)}
              aria-expanded={passportExpanded}
              className="w-full px-2 py-1.5 rounded-xl bg-white/65 dark:bg-[var(--portal-surface)]/75 hover:bg-[var(--theme-accent-soft)] border border-[var(--portal-border)]/80 flex items-center justify-between gap-2 text-right transition-colors"
            >
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-slate-800 dark:text-emerald-100 truncate">
                <Globe className="w-3.5 h-3.5 text-[var(--theme-accent-text)] shrink-0" />
                <span className="truncate">דרכון גלובלי • {activeZone.shortHe}</span>
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-500 dark:text-emerald-300 shrink-0 transition-transform ${
                  passportExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>

            {passportExpanded && (
              <div className="space-y-2 px-0.5 pt-0.5">
                {passportOffer && (
                  <a
                    href={passportOffer.offer.url}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    onClick={() =>
                      onClickAffiliateOffer?.(
                        passportOffer.offer.id,
                        passportOffer.offer.cooldownHours,
                      )
                    }
                    className="block p-2 rounded-xl bg-[var(--theme-accent-soft)] dark:bg-[var(--portal-surface)] border border-[var(--portal-border)] hover:border-[var(--theme-accent)] text-right space-y-1 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-1 text-[9.5px]">
                      <span className="px-1.5 py-0.5 rounded bg-[var(--theme-accent-soft)] text-[var(--theme-accent-text)] font-bold">
                        {passportOffer.offer.badgeHe}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 font-semibold">
                        {passportOffer.offer.ctaHe} ←
                      </span>
                    </div>
                    <div className="text-[11.5px] font-bold text-slate-900 dark:text-white leading-snug">
                      {passportOffer.offer.titleHe}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2">
                      {passportOffer.offer.subtitleHe}
                    </div>
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (onLaunchTravelGroup) {
                      onLaunchTravelGroup(activeZone.id, activeZone.featuredGroupsHe[0] || activeZone.labelHe);
                    } else {
                      onSelectSubsite(activeZone.recommendedSubsite);
                    }
                  }}
                  className="w-full p-2 rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center gap-2 text-right transition-colors"
                >
                  <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[var(--theme-accent)] to-[#c79236] text-white flex items-center justify-center shrink-0">
                    <Gift className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-semibold text-slate-900 dark:text-white leading-snug truncate">
                      קבוצות ב{activeZone.shortHe} ({activeZone.citiesHe})
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {activeZone.featuredGroupsHe.slice(0, 2).join(' · ')}
                    </div>
                  </div>
                </button>

                <div className="flex flex-wrap gap-1">
                  {GLOBAL_TRAVEL_ZONES.map((zone) => {
                    const selected = zone.id === activeZone.id;
                    return (
                      <button
                        key={zone.id}
                        type="button"
                        onClick={() => onSelectTravelZone?.(zone.id)}
                        className={`h-6.5 px-2 rounded-lg text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                          selected
                            ? 'theme-accent-btn'
                            : 'bg-white dark:bg-[var(--portal-surface)] border border-[var(--portal-border)] text-slate-600 dark:text-slate-300 hover:border-[var(--theme-accent)]'
                        }`}
                      >
                        {zone.shortHe}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
