import { useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  Compass,
  Flame,
  Globe,
  Heart,
  HelpCircle,
  LayoutGrid,
  MessageSquare,
  Music2,
  PenTool,
  Pin,
  Radar,
  ShoppingBag,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  EXTENDED_PORTAL_HUBS,
  PRIMARY_PORTAL_HUBS,
  buildHubUrl,
  type PortalHubSpec,
} from '../config/portalHubs';
import {
  GLOBAL_TRAVEL_ZONES,
  PORTAL_INTERESTS,
  type GlobalTravelZoneId,
  type PortalInterestSpec,
} from '../config/interestsAndTravel';
import type { SubsiteId } from '../types/portal';
import type { DatingConnectionIntent } from './DatingSubsite';

export interface HubSubItemAction {
  id: string;
  labelHe: string;
  targetSubsite: SubsiteId;
  searchQuery?: string;
  stageCategory?: string;
  datingIntent?: 'הכל' | DatingConnectionIntent;
}

interface HubCascadeGroup {
  id: string;
  hubId: SubsiteId;
  labelHe: string;
  subtitleHe: string;
  icon: LucideIcon;
  subItems: readonly HubSubItemAction[];
}

export const HUB_CASCADE_GROUPS: readonly HubCascadeGroup[] = [
  {
    id: 'cascade-forum',
    hubId: 'forum',
    labelHe: 'פורומים ודיונים',
    subtitleHe: 'קהילות לפי תחום עניין',
    icon: MessageSquare,
    subItems: [
      { id: 'f-general', labelHe: 'דיבורים וכללי', targetSubsite: 'forum', searchQuery: '' },
      { id: 'f-tech', labelHe: 'טכנולוגיה וגאדג׳טים', targetSubsite: 'forum', searchQuery: 'טכנולוגיה' },
      { id: 'f-gaming', labelHe: 'גיימינג וקונסולות', targetSubsite: 'forum', searchQuery: 'גיימינג' },
      { id: 'f-sport', labelHe: 'ספורט וכושר', targetSubsite: 'forum', searchQuery: 'ספורט' },
      { id: 'f-study', labelHe: 'לימודים ואוניברסיטה', targetSubsite: 'forum', searchQuery: 'לימודים' },
      { id: 'f-music', labelHe: 'מוזיקה, קולנוע וסדרות', targetSubsite: 'forum', searchQuery: 'מוזיקה' },
    ],
  },
  {
    id: 'cascade-dating',
    hubId: 'dating',
    labelHe: 'היכרויות וחברים',
    subtitleHe: 'לפי מטרה · זוגי או חברי',
    icon: Heart,
    subItems: [
      {
        id: 'd-casual',
        labelHe: 'סטוץ וקשר קליל',
        targetSubsite: 'dating',
        datingIntent: 'חברות ודייטים',
      },
      {
        id: 'd-marriage',
        labelHe: 'חתונה וקשר רציני',
        targetSubsite: 'dating',
        datingIntent: 'קשר רציני',
      },
      {
        id: 'd-friends',
        labelHe: 'חברות ושיחה (לא רומנטי)',
        targetSubsite: 'dating',
        datingIntent: 'חברות ושיחה (לא רומנטי)',
      },
      {
        id: 'd-hobbies',
        labelHe: 'שותפים לתחביבים',
        targetSubsite: 'dating',
        datingIntent: 'שותפים לתחביבים',
      },
      {
        id: 'd-shlish',
        labelHe: 'שליש · מסורתי ודתי',
        targetSubsite: 'shlish',
      },
      {
        id: 'd-babylee',
        labelHe: 'בייבילי · הורות משותפת',
        targetSubsite: 'babylee',
      },
    ],
  },
  {
    id: 'cascade-stage',
    hubId: 'stage',
    labelHe: 'במה, שירה וספרות',
    subtitleHe: 'כתיבה יוצרת, קריאה ומשוב',
    icon: PenTool,
    subItems: [
      { id: 's-all', labelHe: 'כל היצירות בבימה', targetSubsite: 'stage', stageCategory: 'הכל' },
      { id: 's-poetry', labelHe: 'שירה ופיוט', targetSubsite: 'stage', stageCategory: 'שירה' },
      { id: 's-stories', labelHe: 'סיפורים קצרים', targetSubsite: 'stage', stageCategory: 'סיפורים' },
      { id: 's-novels', labelHe: 'רומנים ופרקים', targetSubsite: 'stage', stageCategory: 'פרוזה' },
      { id: 's-opinions', labelHe: 'דעות ומסות', targetSubsite: 'stage', stageCategory: 'דעות' },
      { id: 's-lyrics', labelHe: 'מוזיקה ומילים', targetSubsite: 'stage', stageCategory: 'מוזיקה' },
    ],
  },
  {
    id: 'cascade-nightlife',
    hubId: 'nightlife',
    labelHe: 'חיי לילה ובילויים',
    subtitleHe: 'מסיבות, ברים, בתי קפה ו-DJ',
    icon: Music2,
    subItems: [
      { id: 'n-parties', labelHe: 'מסיבות ומועדונים', targetSubsite: 'nightlife', searchQuery: 'מסיבה' },
      { id: 'n-dancebars', labelHe: 'דאנסבארים', targetSubsite: 'nightlife', searchQuery: 'דאנסבר' },
      { id: 'n-bars', labelHe: 'ברים ופאבים', targetSubsite: 'nightlife', searchQuery: 'בר' },
      { id: 'n-cafes', labelHe: 'בתי קפה וישיבה', targetSubsite: 'nightlife', searchQuery: 'קפה' },
      { id: 'n-live', labelHe: 'הופעות חיות ו-DJ', targetSubsite: 'nightlife', searchQuery: 'הופעה' },
      { id: 'n-abroad', labelHe: 'בילויים בחו״ל ותאילנד', targetSubsite: 'nightlife', searchQuery: 'תאילנד' },
    ],
  },
  {
    id: 'cascade-ask',
    hubId: 'ask',
    labelHe: 'שאלות, ייעוץ וטיפים',
    subtitleHe: 'קהילה עונה מהניסיון',
    icon: HelpCircle,
    subItems: [
      { id: 'a-all', labelHe: 'כל השאלות החמות', targetSubsite: 'ask', searchQuery: '' },
      { id: 'a-love', labelHe: 'זוגיות ויחסים', targetSubsite: 'ask', searchQuery: 'זוגיות' },
      { id: 'a-school', labelHe: 'לימודים ובגרויות', targetSubsite: 'schoolsux', searchQuery: '' },
      { id: 'a-tips', labelHe: 'טיפים ומדריכים (Stips)', targetSubsite: 'tips', searchQuery: '' },
      { id: 'a-career', labelHe: 'קריירה וצבא', targetSubsite: 'ask', searchQuery: 'עבודה' },
    ],
  },
  {
    id: 'cascade-radar',
    hubId: 'sector51',
    labelHe: 'רדאר, חלל וגיקים',
    subtitleHe: 'טיסות, אוניות, רקטות ו-EV',
    icon: Radar,
    subItems: [
      { id: 'r-flights', labelHe: 'מכ״ם טיסות חי', targetSubsite: 'sector51', searchQuery: 'טיסות' },
      { id: 'r-naval', labelHe: 'מכ״ם ספינות וימאות', targetSubsite: 'sector51', searchQuery: 'ימאות' },
      { id: 'r-rockets', labelHe: 'שיגורי רקטות וחלל', targetSubsite: 'sector51', searchQuery: 'חלל' },
      { id: 'r-ev', labelHe: 'רכב חשמלי (EV)', targetSubsite: 'sector51', searchQuery: 'חשמלי' },
      { id: 'r-news', labelHe: 'חדשות ומבזקים', targetSubsite: 'news', searchQuery: '' },
    ],
  },
  {
    id: 'cascade-boards',
    hubId: 'marketplace',
    labelHe: 'לוחות, קניות ועבודה',
    subtitleHe: 'יד שנייה, משרות ושותפים',
    icon: ShoppingBag,
    subItems: [
      { id: 'b-market', labelHe: 'יד שנייה ולוחות', targetSubsite: 'marketplace', searchQuery: '' },
      { id: 'b-jobs', labelHe: 'דרושים ומשרות', targetSubsite: 'jobs', searchQuery: '' },
      { id: 'b-partners', labelHe: 'שותפים לטיול', targetSubsite: 'partners', searchQuery: '' },
      { id: 'b-meme', labelHe: 'ממים, צחוקים וסטנדאפ', targetSubsite: 'meme', searchQuery: '' },
    ],
  },
];

const EXTRA_COMMUNITY_HUBS: readonly SubsiteId[] = ['hevre', 'mekusharim', 'girls', 'proud'];

interface PortalHubsDrawerProps {
  open: boolean;
  pinned?: boolean;
  activeSubsite: SubsiteId;
  isHomeHubOpen: boolean;
  unreadBySubsite: Partial<Record<SubsiteId, number>>;
  customDomains?: Partial<Record<SubsiteId, string>>;
  activeInterestId?: string | null;
  pinnedInterests?: string[];
  travelZoneId?: GlobalTravelZoneId;
  onClose: () => void;
  onTogglePin?: () => void;
  onDrawerMouseEnter?: () => void;
  onDrawerMouseLeave?: () => void;
  onSelectHub: (subsite: SubsiteId) => void;
  onSelectSubItem?: (action: HubSubItemAction) => void;
  onSelectHomeOverview: () => void;
  onSelectInterest?: (interest: PortalInterestSpec) => void;
  onTogglePinInterest?: (interestId: string) => void;
  onSelectTravelZone?: (zoneId: GlobalTravelZoneId) => void;
  onOpenHoroscope?: () => void;
  onOpenTradition?: () => void;
  onOpenMysticTools?: () => void;
  onOpenAirportLoad?: () => void;
}

/**
 * Clean, Focused RTL Right-Side Cascading Drawer.
 * - Opens from the RIGHT side (RTL start) on click OR gentle right-edge hover auto-pop.
 * - Expanding/hovering any hub reveals its nested sub-categories (e.g. Forums list, Dating goals, Poetry/Novels, Nightlife venues).
 * - Zero duplicated footer settings/controls so the navigation stays light, fast, and uncluttered.
 */
export function PortalHubsDrawer({
  open,
  pinned = true,
  activeSubsite,
  isHomeHubOpen,
  unreadBySubsite,
  customDomains,
  activeInterestId = null,
  pinnedInterests = [],
  travelZoneId = 'israel',
  onClose,
  onTogglePin,
  onDrawerMouseEnter,
  onDrawerMouseLeave,
  onSelectHub,
  onSelectSubItem,
  onSelectHomeOverview,
  onSelectInterest,
  onTogglePinInterest,
  onSelectTravelZone,
  onOpenHoroscope,
  onOpenTradition,
  onOpenMysticTools,
  onOpenAirportLoad,
}: PortalHubsDrawerProps) {
  const initialExpanded =
    HUB_CASCADE_GROUPS.find(
      (g) => g.hubId === activeSubsite || g.subItems.some((s) => s.targetSubsite === activeSubsite),
    )?.id || 'cascade-forum';

  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(initialExpanded);
  const [interestsExpanded, setInterestsExpanded] = useState(false);
  const [toolsExpanded, setToolsExpanded] = useState(false);

  if (!open) return null;

  const allHubs: PortalHubSpec[] = [...PRIMARY_PORTAL_HUBS, ...EXTENDED_PORTAL_HUBS];
  const extraHubs = EXTRA_COMMUNITY_HUBS.map((id) => allHubs.find((h) => h.id === id)).filter(
    (h): h is PortalHubSpec => Boolean(h),
  );

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal={pinned}
      aria-label="תפריט מתחמי הפורטל"
      onClick={pinned ? onClose : undefined}
      className={`fixed inset-0 z-50 flex justify-start ${
        pinned ? 'bg-slate-950/35 backdrop-blur-[2px]' : 'pointer-events-none bg-transparent'
      }`}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={onDrawerMouseEnter}
        onMouseLeave={onDrawerMouseLeave}
        className="pointer-events-auto rtl-drawer-slide-in milk-glass-drawer bg-white/75 dark:bg-[#071813]/82 backdrop-blur-md border-l border-white/40 dark:border-emerald-200/18 w-[320px] max-w-[88vw] h-full flex flex-col overflow-hidden"
      >
        {/* Crisp Single-Row Drawer Header */}
        <div className="px-4 h-12 border-b border-emerald-950/10 dark:border-emerald-200/12 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
            <span className="font-display font-bold text-sm tracking-tight text-slate-950 dark:text-white truncate">
              מתחמי הפורטל
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {onTogglePin && (
              <button
                type="button"
                onClick={onTogglePin}
                title={pinned ? 'שחרר נעיצה (פתיחה בריחוף)' : 'נעץ מגירה פתוחה'}
                aria-label={pinned ? 'שחרר נעיצה' : 'נעץ מגירה'}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                  pinned
                    ? 'text-[#0f5e43] dark:text-emerald-300 bg-[#0f5e43]/12'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-white/10'
                }`}
              >
                <Pin className={`w-3.5 h-3.5 ${pinned ? 'fill-current' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="סגור מגירת מתחמים"
              className="w-8 h-8 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-white/60 dark:hover:bg-white/10 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Cascading Hubs Body */}
        <div className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-2">
          {/* Portal Main Page */}
          <button
            type="button"
            onClick={() => {
              onSelectHomeOverview();
              onClose();
            }}
            className={`portal-nav-tab w-full flex items-center justify-between gap-2.5 min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-right ${
              isHomeHubOpen
                ? 'portal-nav-tab-active font-bold'
                : 'text-slate-700 dark:text-slate-200'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <LayoutGrid className="w-4 h-4 shrink-0 text-[#0f5e43] dark:text-emerald-400" />
              <span className="truncate">דף הבית · באנרים ורצונות</span>
            </div>
            {isHomeHubOpen && <ChevronLeft className="w-3.5 h-3.5 opacity-80 shrink-0" />}
          </button>

          {/* Cascading Hub Accordion List (Hover OR Click Unfolds Nested Sub-Categories) */}
          <div className="space-y-1 pt-1">
            {HUB_CASCADE_GROUPS.map((group) => {
              const GroupIcon = group.icon;
              const isExpanded = expandedGroupId === group.id;
              const isGroupActive =
                !isHomeHubOpen &&
                (activeSubsite === group.hubId ||
                  group.subItems.some((s) => s.targetSubsite === activeSubsite));

              return (
                <div
                  key={group.id}
                  onMouseEnter={() => setExpandedGroupId(group.id)}
                  className={`rounded-xl border transition-colors ${
                    isExpanded
                      ? 'bg-white/75 dark:bg-[#0f261f]/75 border-white/80 dark:border-emerald-200/18 shadow-2xs'
                      : 'border-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 px-1.5 py-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectHub(group.hubId);
                        onClose();
                      }}
                      className={`portal-nav-tab flex-1 min-w-0 min-h-[38px] px-2 py-1 rounded-xl flex items-center gap-2.5 text-right ${
                        isGroupActive
                          ? 'portal-nav-tab-active font-bold'
                          : 'text-slate-900 dark:text-slate-50 font-semibold'
                      }`}
                    >
                      <GroupIcon className="w-4 h-4 shrink-0 text-[#0f5e43] dark:text-emerald-300" />
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] leading-tight truncate">{group.labelHe}</div>
                        <div className="text-[10px] font-medium text-slate-600 dark:text-slate-300 truncate">
                          {group.subtitleHe}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedGroupId(isExpanded ? null : group.id)}
                      aria-expanded={isExpanded}
                      aria-label={`הצג תת-קטגוריות ב${group.labelHe}`}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-[#0f5e43] dark:hover:text-emerald-300 hover:bg-white/60 dark:hover:bg-[#132922]/80 shrink-0 transition-colors"
                    >
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-150 ${
                          isExpanded ? 'rotate-180 text-[#0f5e43] dark:text-emerald-300' : ''
                        }`}
                      />
                    </button>
                  </div>

                  {/* Unfolded Cascading Sub-List */}
                  {isExpanded && (
                    <div className="px-2 pb-2 pt-1 mr-4 border-r border-emerald-950/15 dark:border-emerald-200/20 space-y-0.5">
                      {group.subItems.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            if (onSelectSubItem) {
                              onSelectSubItem(sub);
                            } else {
                              onSelectHub(sub.targetSubsite);
                            }
                            onClose();
                          }}
                          className="portal-nav-tab w-full min-h-[32px] px-2.5 py-1 rounded-lg text-right text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center justify-between gap-2"
                        >
                          <span className="truncate">{sub.labelHe}</span>
                          <ChevronLeft className="w-3 h-3 opacity-60 shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Collapsible Spirituality, Zmanim & Utilities (Migrated unique links into existing right-hand drawer) */}
          {(onOpenHoroscope || onOpenTradition || onOpenMysticTools || onOpenAirportLoad) && (
            <div className="pt-2 border-t border-emerald-950/10 dark:border-emerald-200/12">
              <button
                type="button"
                onClick={() => setToolsExpanded((v) => !v)}
                aria-expanded={toolsExpanded}
                className="w-full px-2 py-1.5 rounded-xl flex items-center justify-between text-[11.5px] font-bold text-slate-800 dark:text-slate-100 hover:bg-white/65 dark:hover:bg-[#132922]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  <span>רוחניות, זמנים וכלים שימושיים</span>
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${toolsExpanded ? 'rotate-180' : ''}`}
                />
              </button>
              {toolsExpanded && (
                <div className="mt-1 px-1 mr-3 border-r border-emerald-950/15 dark:border-emerald-200/20 space-y-0.5">
                  {onOpenHoroscope && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenHoroscope();
                        onClose();
                      }}
                      className="portal-nav-tab w-full min-h-[32px] px-2.5 py-1 rounded-lg text-right text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center justify-between gap-2"
                    >
                      <span className="truncate">הורוסקופ יומי ושנתי</span>
                      <ChevronLeft className="w-3 h-3 opacity-60 shrink-0" />
                    </button>
                  )}
                  {onOpenMysticTools && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenMysticTools();
                        onClose();
                      }}
                      className="portal-nav-tab w-full min-h-[32px] px-2.5 py-1 rounded-lg text-right text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center justify-between gap-2"
                    >
                      <span className="truncate">טארוט יומי ומחשבון גימטריה</span>
                      <ChevronLeft className="w-3 h-3 opacity-60 shrink-0" />
                    </button>
                  )}
                  {onOpenTradition && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onOpenTradition();
                          onClose();
                        }}
                        className="portal-nav-tab w-full min-h-[32px] px-2.5 py-1 rounded-lg text-right text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center justify-between gap-2"
                      >
                        <span className="truncate">סידור, תהילים, עומר ומצפן</span>
                        <ChevronLeft className="w-3 h-3 opacity-60 shrink-0" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onOpenTradition();
                          onClose();
                        }}
                        className="portal-nav-tab w-full min-h-[32px] px-2.5 py-1 rounded-lg text-right text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center justify-between gap-2"
                      >
                        <span className="truncate">זמני כניסת שבת וזמני היום</span>
                        <ChevronLeft className="w-3 h-3 opacity-60 shrink-0" />
                      </button>
                    </>
                  )}
                  {onOpenAirportLoad && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenAirportLoad();
                        onClose();
                      }}
                      className="portal-nav-tab w-full min-h-[32px] px-2.5 py-1 rounded-lg text-right text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center justify-between gap-2"
                    >
                      <span className="truncate">מד עומס בנתב״ג</span>
                      <ChevronLeft className="w-3 h-3 opacity-60 shrink-0" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onSelectHub('shlish');
                      onClose();
                    }}
                    className="portal-nav-tab w-full min-h-[32px] px-2.5 py-1 rounded-lg text-right text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center justify-between gap-2"
                  >
                    <span className="truncate">שליש · היכרויות למגזר הדתי</span>
                    <ChevronLeft className="w-3 h-3 opacity-60 shrink-0" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Extra Communities Compact Row */}
          {extraHubs.length > 0 && (
            <div className="pt-2 border-t border-[#e2e5dc] dark:border-[#1c352c]">
              <div className="px-2 mb-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                קהילות נוספות
              </div>
              <div className="grid grid-cols-2 gap-1">
                {extraHubs.map((hub) => {
                  const Icon = hub.icon;
                  const active = !isHomeHubOpen && activeSubsite === hub.id;
                  return (
                    <a
                      key={hub.id}
                      href={buildHubUrl(hub.id, customDomains)}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                        e.preventDefault();
                        onSelectHub(hub.id);
                        onClose();
                      }}
                      className={`portal-nav-tab min-h-[34px] px-2.5 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 truncate ${
                        active
                          ? 'portal-nav-tab-active font-bold'
                          : 'bg-white/70 dark:bg-[#0f261f]/70 border border-white/60 dark:border-emerald-200/12 text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0 text-[#0f5e43] dark:text-emerald-300" />
                      <span className="truncate">{hub.shortLabelHe}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {/* Global Travel Passport */}
          {onSelectTravelZone && (
            <div className="pt-2 border-t border-emerald-950/10 dark:border-emerald-200/12">
              <div className="px-2 mb-1.5 flex items-center gap-1 text-[11px] font-bold text-[#0f5e43] dark:text-emerald-300">
                <Globe className="w-3.5 h-3.5" />
                <span>דרכון עולמי</span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {GLOBAL_TRAVEL_ZONES.map((zone) => {
                  const active = zone.id === travelZoneId;
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => {
                        onSelectTravelZone(zone.id);
                        onClose();
                      }}
                      className={`portal-nav-tab min-h-[32px] px-2.5 rounded-xl text-[11px] font-semibold text-right truncate ${
                        active
                          ? 'portal-nav-tab-active font-bold'
                          : 'bg-white/70 dark:bg-[#0f261f]/70 border border-white/60 dark:border-emerald-200/12 text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {zone.shortHe}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Collapsible 25 Interests Drawer Section */}
          {onSelectInterest && (
            <div className="pt-2 border-t border-[#e2e5dc] dark:border-[#1c352c] pb-2">
              <button
                type="button"
                onClick={() => setInterestsExpanded((v) => !v)}
                className="w-full px-2 py-1.5 rounded-xl flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-[#eff3ee] dark:hover:bg-[#132922]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#c79236]" />
                  <span>תחומי עניין ({PORTAL_INTERESTS.length})</span>
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${interestsExpanded ? 'rotate-180' : ''}`}
                />
              </button>
              {interestsExpanded && (
                <div className="mt-1.5 flex flex-wrap gap-1 px-1">
                  {PORTAL_INTERESTS.map((item) => {
                    const active = activeInterestId === item.id;
                    const isPinned = pinnedInterests.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectInterest(item);
                          onClose();
                        }}
                        onContextMenu={(e) => {
                          if (!onTogglePinInterest) return;
                          e.preventDefault();
                          onTogglePinInterest(item.id);
                        }}
                        className={`portal-nav-tab px-2.5 py-1 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 ${
                          active
                            ? 'portal-nav-tab-active font-bold'
                            : 'bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {isPinned && <Flame className="w-3 h-3 text-[#c79236]" />}
                        <span>{item.labelHe}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
