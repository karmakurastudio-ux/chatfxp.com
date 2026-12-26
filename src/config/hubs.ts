import {
  Film,
  Gamepad2,
  Heart,
  HelpCircle,
  Home,
  MessageSquare,
  Music2,
  Newspaper,
  PenTool,
  Radar,
  ShoppingBag,
  type LucideIcon,
} from 'lucide-react';
import type { RegionFeatureFlags, RegionPack } from './regions/types';
import type { SubsiteId } from '../types/portal';
import type { DatingConnectionIntent } from '../components/DatingSubsite';

/**
 * Single Source of Truth for portal navigation:
 * - Top Bar: strictly 5 primary global pillars (`home`, `forum`, `video`, `news`, `games`)
 * - Left Rail / Drawer: grouped hubs + nested shortcuts (including `nightlife`, `dating`, `stage`, `sector51`, boards)
 * - Mobile Sheet: filtered by active RegionPack feature flags
 */

export type PrimaryTopTabId = 'home' | 'forum' | 'video' | 'news' | 'games';

export interface PrimaryTopTabSpec {
  id: PrimaryTopTabId;
  targetKind: 'home_overview' | 'subsite' | 'shell_tab';
  subsite?: SubsiteId;
  shellTab?: 'home' | 'video' | 'games';
  icon: LucideIcon;
  label: string;
  shortLabel: string;
}

export function getPrimaryTopTabs(region: RegionPack): PrimaryTopTabSpec[] {
  const { tabs } = region.strings;
  return [
    {
      id: 'home',
      targetKind: 'home_overview',
      shellTab: 'home',
      icon: Home,
      label: tabs.homeFull,
      shortLabel: tabs.home,
    },
    {
      id: 'forum',
      targetKind: 'subsite',
      subsite: 'forum',
      shellTab: 'home',
      icon: MessageSquare,
      label: tabs.forumFull,
      shortLabel: tabs.forum,
    },
    {
      id: 'video',
      targetKind: 'shell_tab',
      shellTab: 'video',
      icon: Film,
      label: tabs.videoFull,
      shortLabel: tabs.video,
    },
    {
      id: 'news',
      targetKind: 'subsite',
      subsite: 'news',
      shellTab: 'home',
      icon: Newspaper,
      label: tabs.newsFull,
      shortLabel: tabs.news,
    },
    {
      id: 'games',
      targetKind: 'shell_tab',
      shellTab: 'games',
      icon: Gamepad2,
      label: tabs.gamesFull,
      shortLabel: tabs.games,
    },
  ];
}

export interface HubSubItemAction {
  id: string;
  labelHe: string;
  labelEn: string;
  targetSubsite: SubsiteId;
  searchQuery?: string;
  stageCategory?: string;
  datingIntent?: 'הכל' | DatingConnectionIntent;
  requiredFeature?: keyof RegionFeatureFlags;
}

export interface HubGroupSpec {
  id: string;
  hubId: SubsiteId;
  labelHe: string;
  labelEn: string;
  subtitleHe: string;
  subtitleEn: string;
  icon: LucideIcon;
  requiredFeature?: keyof RegionFeatureFlags;
  subItems: readonly HubSubItemAction[];
}

export const HUB_GROUPS: readonly HubGroupSpec[] = [
  {
    id: 'group-forum',
    hubId: 'forum',
    labelHe: 'פורומים ודיונים',
    labelEn: 'Forums & Discussions',
    subtitleHe: 'קהילות לפי תחום עניין',
    subtitleEn: 'Topic-based communities',
    icon: MessageSquare,
    subItems: [
      { id: 'f-general', labelHe: 'דיבורים וכללי', labelEn: 'General Lounge', targetSubsite: 'forum', searchQuery: '' },
      { id: 'f-tech', labelHe: 'טכנולוגיה וגאדג׳טים', labelEn: 'Tech & Gadgets', targetSubsite: 'forum', searchQuery: 'טכנולוגיה' },
      { id: 'f-gaming', labelHe: 'גיימינג וקונסולות', labelEn: 'Gaming & Consoles', targetSubsite: 'forum', searchQuery: 'גיימינג' },
      { id: 'f-sport', labelHe: 'ספורט וכושר', labelEn: 'Sports & Fitness', targetSubsite: 'forum', searchQuery: 'ספורט' },
      { id: 'f-study', labelHe: 'לימודים ואוניברסיטה', labelEn: 'Studies & Campus', targetSubsite: 'forum', searchQuery: 'לימודים' },
      { id: 'f-music', labelHe: 'מוזיקה, קולנוע וסדרות', labelEn: 'Music, Film & TV', targetSubsite: 'forum', searchQuery: 'מוזיקה' },
    ],
  },
  {
    id: 'group-nightlife',
    hubId: 'nightlife',
    labelHe: 'חיי לילה ובילויים',
    labelEn: 'Nightlife & Events',
    subtitleHe: 'מסיבות, ברים, בתי קפה ו-DJ',
    subtitleEn: 'Clubs, rooftops, bars & live DJs',
    icon: Music2,
    subItems: [
      { id: 'n-parties', labelHe: 'מסיבות ומועדונים', labelEn: 'Parties & Clubs', targetSubsite: 'nightlife', searchQuery: 'מסיבה' },
      { id: 'n-dancebars', labelHe: 'דאנסבארים וגגות', labelEn: 'Dancebars & Rooftops', targetSubsite: 'nightlife', searchQuery: 'דאנסבר' },
      { id: 'n-bars', labelHe: 'ברים ופאבים', labelEn: 'Bars & Pubs', targetSubsite: 'nightlife', searchQuery: 'בר' },
      { id: 'n-cafes', labelHe: 'בתי קפה וישיבה', labelEn: 'Cafes & Lounges', targetSubsite: 'nightlife', searchQuery: 'קפה' },
      { id: 'n-live', labelHe: 'הופעות חיות ו-DJ', labelEn: 'Live Music & DJs', targetSubsite: 'nightlife', searchQuery: 'הופעה' },
      { id: 'n-abroad', labelHe: 'בילויים בחו״ל ותאילנד', labelEn: 'Global Nightlife Guides', targetSubsite: 'nightlife', searchQuery: 'תאילנד' },
    ],
  },
  {
    id: 'group-dating',
    hubId: 'dating',
    labelHe: 'היכרויות וחברים',
    labelEn: 'Dating & Friends',
    subtitleHe: 'לפי מטרה · זוגי או חברי',
    subtitleEn: 'Connections by intent',
    icon: Heart,
    subItems: [
      { id: 'd-casual', labelHe: 'סטוץ וקשר קליל', labelEn: 'Casual & Dates', targetSubsite: 'dating', datingIntent: 'חברות ודייטים' },
      { id: 'd-marriage', labelHe: 'חתונה וקשר רציני', labelEn: 'Serious Relationship', targetSubsite: 'dating', datingIntent: 'קשר רציני' },
      { id: 'd-friends', labelHe: 'חברות ושיחה (לא רומנטי)', labelEn: 'Friends & Chat', targetSubsite: 'dating', datingIntent: 'חברות ושיחה (לא רומנטי)' },
      { id: 'd-hobbies', labelHe: 'שותפים לתחביבים', labelEn: 'Hobby Partners', targetSubsite: 'dating', datingIntent: 'שותפים לתחביבים' },
      { id: 'd-shlish', labelHe: 'שליש · מסורתי ודתי', labelEn: 'Shlish · Faith Match', targetSubsite: 'shlish', requiredFeature: 'shidduch' },
      { id: 'd-babylee', labelHe: 'בייבילי · הורות משותפת', labelEn: 'Co-Parenting', targetSubsite: 'babylee' },
    ],
  },
  {
    id: 'group-stage',
    hubId: 'stage',
    labelHe: 'במה, שירה וספרות',
    labelEn: 'Stage & Creative Writing',
    subtitleHe: 'כתיבה יוצרת, קריאה ומשוב',
    subtitleEn: 'Poetry, fiction & creator showcase',
    icon: PenTool,
    subItems: [
      { id: 's-all', labelHe: 'כל היצירות בבימה', labelEn: 'All Works', targetSubsite: 'stage', stageCategory: 'הכל' },
      { id: 's-poetry', labelHe: 'שירה ופיוט', labelEn: 'Poetry', targetSubsite: 'stage', stageCategory: 'שירה' },
      { id: 's-stories', labelHe: 'סיפורים קצרים', labelEn: 'Short Stories', targetSubsite: 'stage', stageCategory: 'סיפורים' },
      { id: 's-novels', labelHe: 'רומנים ופרקים', labelEn: 'Novels & Chapters', targetSubsite: 'stage', stageCategory: 'פרוזה' },
      { id: 's-opinions', labelHe: 'דעות ומסות', labelEn: 'Essays & Opinions', targetSubsite: 'stage', stageCategory: 'דעות' },
      { id: 's-lyrics', labelHe: 'מוזיקה ומילים', labelEn: 'Lyrics & Music', targetSubsite: 'stage', stageCategory: 'מוזיקה' },
    ],
  },
  {
    id: 'group-ask',
    hubId: 'ask',
    labelHe: 'שאלות, ייעוץ וטיפים',
    labelEn: 'Ask & Advice',
    subtitleHe: 'קהילה עונה מהניסיון',
    subtitleEn: 'Anonymous Q&A, polls & tips',
    icon: HelpCircle,
    subItems: [
      { id: 'a-all', labelHe: 'כל השאלות החמות', labelEn: 'Hot Questions', targetSubsite: 'ask', searchQuery: '' },
      { id: 'a-love', labelHe: 'זוגיות ויחסים', labelEn: 'Relationships', targetSubsite: 'ask', searchQuery: 'זוגיות' },
      { id: 'a-school', labelHe: 'לימודים ובגרויות', labelEn: 'Study Notes', targetSubsite: 'schoolsux', searchQuery: '' },
      { id: 'a-tips', labelHe: 'טיפים ומדריכים', labelEn: 'Tips & Guides', targetSubsite: 'tips', searchQuery: '' },
      { id: 'a-career', labelHe: 'קריירה וצבא', labelEn: 'Career & Life', targetSubsite: 'ask', searchQuery: 'עבודה' },
    ],
  },
  {
    id: 'group-radar',
    hubId: 'sector51',
    labelHe: 'רדאר, חלל וגיקים',
    labelEn: 'Sector 51 · Radar & Tech',
    subtitleHe: 'טיסות, אוניות, רקטות ו-EV',
    subtitleEn: 'Flights, launches, GPU & EV',
    icon: Radar,
    subItems: [
      { id: 'r-flights', labelHe: 'מכ״ם טיסות חי', labelEn: 'Live Flight Radar', targetSubsite: 'sector51', searchQuery: 'טיסות' },
      { id: 'r-naval', labelHe: 'מכ״ם ספינות וימאות', labelEn: 'Marine Radar', targetSubsite: 'sector51', searchQuery: 'ימאות' },
      { id: 'r-rockets', labelHe: 'שיגורי רקטות וחלל', labelEn: 'Space Launches', targetSubsite: 'sector51', searchQuery: 'חלל' },
      { id: 'r-ev', labelHe: 'רכב חשמלי (EV)', labelEn: 'EV & Hardware', targetSubsite: 'sector51', searchQuery: 'חשמלי' },
      { id: 'r-news', labelHe: 'חדשות ומבזקים', labelEn: 'News & Security', targetSubsite: 'news', searchQuery: '' },
    ],
  },
  {
    id: 'group-boards',
    hubId: 'marketplace',
    labelHe: 'לוחות, קניות ועבודה',
    labelEn: 'Marketplace, Jobs & Travel',
    subtitleHe: 'יד שנייה, משרות ושותפים',
    subtitleEn: 'Classifieds, careers & travel buddies',
    icon: ShoppingBag,
    subItems: [
      { id: 'b-market', labelHe: 'יד שנייה ולוחות', labelEn: 'Marketplace', targetSubsite: 'marketplace', searchQuery: '' },
      { id: 'b-jobs', labelHe: 'דרושים ומשרות', labelEn: 'Jobs Board', targetSubsite: 'jobs', searchQuery: '' },
      { id: 'b-partners', labelHe: 'שותפים לטיול', labelEn: 'Travel Partners', targetSubsite: 'partners', searchQuery: '' },
      { id: 'b-meme', labelHe: 'ממים, צחוקים וסטנדאפ', labelEn: 'Memes & Comedy', targetSubsite: 'meme', searchQuery: '' },
    ],
  },
];

export const EXTRA_COMMUNITY_HUBS: readonly SubsiteId[] = ['hevre', 'mekusharim', 'girls', 'proud'];

export function getVisibleHubGroups(features: RegionFeatureFlags): HubGroupSpec[] {
  return HUB_GROUPS.filter((g) => !g.requiredFeature || features[g.requiredFeature]).map((g) => ({
    ...g,
    subItems: g.subItems.filter((item) => !item.requiredFeature || features[item.requiredFeature]),
  }));
}
