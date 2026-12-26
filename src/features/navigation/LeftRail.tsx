import { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Globe,
  LayoutGrid,
  Pin,
  Sparkles,
  X,
} from 'lucide-react';
import { RightDrawerConsolidatedTools } from '../../components/drawer/RightDrawerConsolidatedTools';
import {
  EXTRA_COMMUNITY_HUBS,
  getVisibleHubGroups,
  type HubSubItemAction,
} from '../../config/hubs';
import {
  GLOBAL_TRAVEL_ZONES,
  PORTAL_INTERESTS,
  type GlobalTravelZoneId,
  type PortalInterestSpec,
} from '../../config/interestsAndTravel';
import {
  EXTENDED_PORTAL_HUBS,
  PRIMARY_PORTAL_HUBS,
  buildHubUrl,
  type PortalHubSpec,
} from '../../config/portalHubs';
import { useLocale } from '../../core/locale/LocaleContext';
import type { SubsiteId } from '../../types/portal';
import type { TraditionLevel } from '../../types/portalSuite';

export interface LeftRailProps {
  open: boolean;
  pinned?: boolean;
  activeSubsite: SubsiteId;
  isHomeHubOpen: boolean;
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
  traditionLevel?: TraditionLevel;
  activeSpiritualityModule?: 'horoscope' | 'tradition' | 'mystic_tools' | null;
}

/**
 * Single canonical Grouped Hubs Drawer / Start-Side Navigation Rail.
 * Driven by src/config/hubs.ts + active RegionPack feature flags.
 * Uses logical CSS (start/end, ps/pe, border-e, border-s) so RTL (IL) and LTR (US) mirror cleanly.
 * Houses the single canonical RightDrawerConsolidatedTools block (eliminating duplication in PortalHomeHub).
 */
export function LeftRail({
  open,
  pinned = true,
  activeSubsite,
  isHomeHubOpen,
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
  traditionLevel = 'secular',
  activeSpiritualityModule = null,
}: LeftRailProps) {
  const { region, features, dir } = useLocale();
  const isEn = region.language === 'en';
  const visibleGroups = getVisibleHubGroups(features);

  const initialExpanded =
    visibleGroups.find(
      (g) => g.hubId === activeSubsite || g.subItems.some((s) => s.targetSubsite === activeSubsite),
    )?.id || visibleGroups[0]?.id || null;

  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(initialExpanded);
  const [selectedSubItemId, setSelectedSubItemId] = useState<string | null>(null);
  const [interestsExpanded, setInterestsExpanded] = useState(false);
  const swipeStartXRef = useRef<number | null>(null);
  const swipeStartYRef = useRef<number | null>(null);

  if (!open) return null;

  const allHubs: PortalHubSpec[] = [...PRIMARY_PORTAL_HUBS, ...EXTENDED_PORTAL_HUBS];
  const extraHubs = EXTRA_COMMUNITY_HUBS.map((id) => allHubs.find((h) => h.id === id)).filter(
    (h): h is PortalHubSpec => Boolean(h),
  );

  const activeItemClass =
    'relative overflow-hidden bg-[var(--accent-soft)] border border-[var(--accent)]/40 text-[var(--text-primary)] font-semibold';
  const hoverItemClass =
    'relative border border-transparent hover:bg-[var(--surface-muted)] text-[var(--text-primary)] transition-all duration-150';

  const ChevronNav = dir === 'rtl' ? ChevronLeft : ChevronRight;

  return (
    <div
      dir={dir}
      role="dialog"
      aria-modal={pinned}
      aria-label={isEn ? 'Portal Hubs Navigation' : 'תפריט מתחמי הפורטל'}
      onClick={pinned ? onClose : undefined}
      className={`fixed inset-0 z-50 flex justify-start ${
        pinned ? 'bg-slate-950/30' : 'pointer-events-none bg-transparent'
      }`}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={onDrawerMouseEnter}
        onMouseLeave={onDrawerMouseLeave}
        onTouchStart={(e) => {
          swipeStartXRef.current = e.touches[0]?.clientX ?? null;
          swipeStartYRef.current = e.touches[0]?.clientY ?? null;
        }}
        onTouchEnd={(e) => {
          const sx = swipeStartXRef.current;
          const sy = swipeStartYRef.current;
          swipeStartXRef.current = null;
          swipeStartYRef.current = null;
          if (sx === null || sy === null) return;
          const ex = e.changedTouches[0]?.clientX ?? sx;
          const ey = e.changedTouches[0]?.clientY ?? sy;
          const dx = ex - sx;
          const dy = Math.abs(ey - sy);
          const closedBySwipe = dir === 'rtl' ? dx > 56 : dx < -56;
          if (closedBySwipe && dy < 48) {
            onClose();
          }
        }}
        className="pointer-events-auto bg-[var(--surface-elevated)] border-e border-[var(--border)] shadow-2xl w-[320px] max-w-[88vw] h-dvh max-h-dvh flex flex-col overflow-hidden text-[var(--text-primary)]"
      >
        {/* Drawer Header */}
        <div className="px-4 h-14 sm:h-12 border-b border-[var(--border)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span className="font-display font-bold text-sm tracking-tight text-[var(--text-primary)] truncate">
              {isEn ? 'Portal Hubs' : 'מתחמי הפורטל'}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {onTogglePin && (
              <button
                type="button"
                onClick={onTogglePin}
                title={
                  pinned
                    ? isEn ? 'Unpin drawer' : 'שחרר נעיצה (פתיחה בריחוף)'
                    : isEn ? 'Pin drawer open' : 'נעץ מגירה פתוחה'
                }
                aria-label={pinned ? (isEn ? 'Unpin drawer' : 'שחרר נעיצה') : (isEn ? 'Pin drawer' : 'נעץ מגירה')}
                className={`min-w-[44px] min-h-[44px] sm:min-w-[32px] sm:min-h-[32px] rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  pinned
                    ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]'
                }`}
              >
                <Pin className={`w-3.5 h-3.5 ${pinned ? 'fill-current' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close hubs drawer' : 'סגור מגירת מתחמים'}
              className="min-w-[44px] min-h-[44px] sm:min-w-[32px] sm:min-h-[32px] rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Hubs Body */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar px-2.5 py-2.5 space-y-2 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
          {/* Home Overview */}
          <button
            type="button"
            onClick={() => {
              setSelectedSubItemId(null);
              onSelectHomeOverview();
              onClose();
            }}
            aria-current={isHomeHubOpen && !activeSpiritualityModule ? 'page' : undefined}
            className={`w-full flex items-center justify-between gap-2.5 min-h-[44px] sm:min-h-[40px] px-3 py-1.5 rounded-xl text-xs text-start cursor-pointer ${
              isHomeHubOpen && !activeSpiritualityModule ? activeItemClass : `font-semibold ${hoverItemClass}`
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <LayoutGrid className="w-4 h-4 shrink-0 text-[var(--accent)]" />
              <span className="truncate">
                {isEn ? 'Home · For You Feed' : 'דף הבית · פיד פתוח'}
              </span>
            </div>
            {isHomeHubOpen && !activeSpiritualityModule && (
              <span className="inline-flex items-center gap-1.5 shrink-0">
                <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
                <ChevronNav className="w-3.5 h-3.5 opacity-80" />
              </span>
            )}
          </button>

          {/* Grouped Hubs Accordion (from src/config/hubs.ts) */}
          <div className="space-y-1 pt-1">
            {visibleGroups.map((group) => {
              const GroupIcon = group.icon;
              const isExpanded = expandedGroupId === group.id;
              const isGroupActive =
                !isHomeHubOpen &&
                !activeSpiritualityModule &&
                (activeSubsite === group.hubId ||
                  group.subItems.some((s) => s.targetSubsite === activeSubsite));

              return (
                <div
                  key={group.id}
                  onMouseEnter={() => setExpandedGroupId(group.id)}
                  className={`rounded-xl border transition-all duration-150 ${
                    isGroupActive
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)]/35'
                      : isExpanded
                        ? 'bg-[var(--surface)] border-[var(--border)]'
                        : 'border-transparent hover:border-[var(--border)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 px-1.5 py-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSubItemId(null);
                        onSelectHub(group.hubId);
                        onClose();
                      }}
                      aria-current={isGroupActive ? 'page' : undefined}
                      className={`flex-1 min-w-0 min-h-[38px] px-2.5 py-1 rounded-xl flex items-center gap-2.5 text-start cursor-pointer ${
                        isGroupActive ? activeItemClass : `font-semibold ${hoverItemClass}`
                      }`}
                    >
                      <GroupIcon className="w-4 h-4 shrink-0 text-[var(--accent)]" />
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] leading-tight truncate flex items-center gap-1.5">
                          <span className="truncate">{isEn ? group.labelEn : group.labelHe}</span>
                          {isGroupActive && (
                            <span
                              aria-hidden="true"
                              className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0"
                            />
                          )}
                        </div>
                        <div className="text-[10px] font-medium text-[var(--text-secondary)] truncate">
                          {isEn ? group.subtitleEn : group.subtitleHe}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedGroupId(isExpanded ? null : group.id)}
                      aria-expanded={isExpanded}
                      aria-label={isEn ? `Toggle ${group.labelEn}` : `הצג תת-קטגוריות ב${group.labelHe}`}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--surface-muted)] shrink-0 transition-colors cursor-pointer"
                    >
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-150 ${
                          isExpanded ? 'rotate-180 text-[var(--accent)]' : ''
                        }`}
                      />
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="px-2 pb-2 pt-1 ms-4 border-s border-[var(--border)] space-y-0.5">
                      {group.subItems.map((sub) => {
                        const isSubActive =
                          !isHomeHubOpen &&
                          !activeSpiritualityModule &&
                          (selectedSubItemId === sub.id ||
                            (selectedSubItemId === null &&
                              sub.targetSubsite === activeSubsite &&
                              !sub.searchQuery &&
                              !sub.stageCategory &&
                              !sub.datingIntent));
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              setSelectedSubItemId(sub.id);
                              if (onSelectSubItem) {
                                onSelectSubItem(sub);
                              } else {
                                onSelectHub(sub.targetSubsite);
                              }
                              onClose();
                            }}
                            aria-current={isSubActive ? 'page' : undefined}
                            className={`w-full min-h-[32px] px-2.5 py-1 rounded-lg text-start text-xs flex items-center justify-between gap-2 cursor-pointer ${
                              isSubActive ? activeItemClass : `font-medium ${hoverItemClass}`
                            }`}
                          >
                            <span className="truncate">{isEn ? sub.labelEn : sub.labelHe}</span>
                            <ChevronNav
                              className={`w-3 h-3 shrink-0 ${
                                isSubActive ? 'opacity-100 text-[var(--accent)]' : 'opacity-60'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Single Canonical Consolidated Spirituality/Zmanim/Utilities Section (Region-gated) */}
          {(features.shabbatZmanim || features.dailyPasuk) && (
            <RightDrawerConsolidatedTools
              variant="drawer"
              traditionLevel={traditionLevel}
              activeSubsite={isHomeHubOpen ? undefined : activeSubsite}
              activeSpiritualityModule={activeSpiritualityModule}
              onSelectSubsite={onSelectHub}
              onOpenHoroscope={onOpenHoroscope}
              onOpenTradition={onOpenTradition}
              onOpenMysticTools={onOpenMysticTools}
              onOpenAirportLoad={onOpenAirportLoad}
              onAfterNavigate={onClose}
            />
          )}

          {/* Extra Communities Compact Row */}
          {extraHubs.length > 0 && (
            <div className="pt-2 border-t border-[var(--border)]">
              <div className="px-2 mb-1.5 text-[11px] font-bold text-[var(--text-secondary)]">
                {isEn ? 'More Communities' : 'קהילות נוספות'}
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
                      className={`relative overflow-hidden min-h-[34px] px-2.5 rounded-xl text-[11px] flex items-center gap-1.5 truncate transition-all duration-150 ${
                        active
                          ? activeItemClass
                          : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] font-semibold hover:bg-[var(--surface-muted)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" />
                      <span className="truncate">{hub.shortLabelHe}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {/* Global Travel Passport */}
          {onSelectTravelZone && (
            <div className="pt-2 border-t border-[var(--border)]">
              <div className="px-2 mb-1.5 flex items-center gap-1 text-[11px] font-bold text-[var(--accent)]">
                <Globe className="w-3.5 h-3.5" />
                <span>{isEn ? 'Global Passport' : 'דרכון עולמי'}</span>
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
                      className={`min-h-[32px] px-2.5 rounded-xl text-[11px] flex items-center gap-1.5 truncate transition-colors cursor-pointer ${
                        active
                          ? activeItemClass
                          : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] font-semibold hover:bg-[var(--surface-muted)]'
                      }`}
                    >
                      <Globe className="w-3 h-3 shrink-0 text-[var(--accent)]" />
                      <span className="truncate">{zone.shortHe}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pinned Interests Collapsible */}
          {onSelectInterest && (
            <div className="pt-2 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => setInterestsExpanded((v) => !v)}
                aria-expanded={interestsExpanded}
                className="w-full px-2 py-1.5 rounded-lg flex items-center justify-between text-[11px] font-bold text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>{isEn ? 'Interests & Tags' : 'תחומי עניין ותגיות'}</span>
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${interestsExpanded ? 'rotate-180' : ''}`}
                />
              </button>
              {interestsExpanded && (
                <div className="mt-1.5 flex flex-wrap gap-1 px-1">
                  {PORTAL_INTERESTS.map((interest) => {
                    const isPinned = pinnedInterests.includes(interest.id);
                    const isActive = activeInterestId === interest.id;
                    return (
                      <div key={interest.id} className="inline-flex items-center">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectInterest(interest);
                            onClose();
                          }}
                          className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                            isActive
                              ? 'theme-accent-btn'
                              : isPinned
                                ? 'bg-[var(--accent-soft)] text-[var(--theme-accent-text)] border border-[var(--accent)]/30'
                                : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'
                          }`}
                        >
                          {interest.labelHe}
                        </button>
                        {onTogglePinInterest && (
                          <button
                            type="button"
                            onClick={() => onTogglePinInterest(interest.id)}
                            aria-label={isPinned ? 'Unpin' : 'Pin'}
                            className="ms-0.5 w-5 h-5 rounded inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer"
                          >
                            <Pin className={`w-2.5 h-2.5 ${isPinned ? 'fill-current text-[var(--accent)]' : ''}`} />
                          </button>
                        )}
                      </div>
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
