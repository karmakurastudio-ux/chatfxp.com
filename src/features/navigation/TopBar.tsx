import { useMemo, useRef } from 'react';
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  Crown,
  Globe,
  LogIn,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Palette,
  Plus,
  QrCode,
  Search,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tag,
  Trees,
  User as UserIcon,
  Users,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ChatFxpMark, UserAvatar } from '../../components/PortalLogo';
import { FriendsRequestsPopover } from '../../components/FriendsRequestsPopover';
import { HeaderCompactPulseChip } from '../../components/LivePulseAndRssBar';
import { RadioTunerNavBar, type RadioTunerTab } from '../../components/RadioTunerNavBar';
import { TopBarStringLights } from '../../components/TopBarStringLights';
import { getPrimaryTopTabs, type PrimaryTopTabSpec } from '../../config/hubs';
import type {
  AmbianceThemeSpec,
  ResolvedSkinState,
  SkinUserPrefs,
} from '../../config/ambianceThemes';
import type { GlobalTravelZone } from '../../config/interestsAndTravel';
import type { PortalHubSpec } from '../../config/portalHubs';
import type { SubsiteThemeSpec } from '../../config/subsiteThemes';
import { useLocale } from '../../core/locale/LocaleContext';
import type { ShellTabId } from '../../core/routing/usePortalRouter';
import { useUIStore } from '../../core/store/useUIStore';
import { NotificationsMenu, type NotificationsMenuProps } from '../notifications/NotificationsMenu';
import type { LocationPreset } from '../../services/locationService';
import type {
  CirclePersonaProfile,
  PendingCircleInvite,
} from '../../hooks/useMaslowSocialCircle';
import type { PortalNotification } from '../../hooks/useFollowNotifications';
import type { SpiritualityModuleId } from '../../components/SpiritualityAndToolsHub';
import type { LivePrayerAlertKey } from '../../data/prayers';
import type {
  IsraelPulseData,
  PublicProfile,
  SubsiteId,
  UserRoleTier,
} from '../../types/portal';
import type { UserProfileTraditionSettings } from '../../types/portalSuite';

export interface OnlineContactEntry {
  profile: PublicProfile;
  isCompanion?: boolean;
  badgeHe?: string;
  statusHe: string;
}

export interface TopBarProps {
  activeTab: ShellTabId;
  activeSubsite: SubsiteId;
  activeHub: PortalHubSpec;
  showHomeHubOverview: boolean;
  drawerOpen: boolean;
  theme: 'light' | 'dark';
  activeAmbiance: AmbianceThemeSpec;
  skinPrefs: SkinUserPrefs;
  resolvedSkin: ResolvedSkinState;
  activeSubsiteTheme: SubsiteThemeSpec | null;
  isPageScrolled: boolean;
  // Role preview
  isActualFounder: boolean;
  rolePreview: { role: UserRoleTier } | null;
  onClearRolePreview: () => void;
  // Search
  searchOpen: boolean;
  searchQuery: string;
  onSetSearchOpen: (open: boolean) => void;
  onSetSearchQuery: (q: string) => void;
  // Location & pulse
  detectedCity: string;
  userCountry: string;
  userTimeZone: string;
  userLocale: string;
  gpsCoords: { lat: number; lng: number } | null;
  gpsBusy: boolean;
  pulseCompanionZone: GlobalTravelZone;
  traditionSettings: UserProfileTraditionSettings;
  onTogglePrayerAlerts: () => void;
  onOpenSiddur: (prayerContext?: LivePrayerAlertKey) => void;
  onOpenZmanim: () => void;
  onSelectLocationPreset: (preset: LocationPreset) => void;
  onRequestBrowserGps: () => void;
  onPulseEventsLoaded: (events: IsraelPulseData['events']) => void;
  onOpenElaboration: (tab: 'weather' | 'markets' | 'calendar' | 'broker' | 'radar') => void;
  // Social & contacts
  communityMembers: PublicProfile[];
  dynamicOnlineEntries: OnlineContactEntry[];
  effectiveUid: string | null;
  effectiveProfile: PublicProfile | null;
  isEffectivelySignedIn: boolean;
  hasAuthUser: boolean;
  isActualGlobalAdmin: boolean;
  canOpenGovernance: boolean;
  pendingReportsCount: number;
  blockedUsersCount: number;
  favoritePostIdsCount: number;
  simActiveProfileCount: number;
  // Social circle
  circlePendingInvite: { invite: PendingCircleInvite; persona: CirclePersonaProfile } | null;
  circleAcceptedFriends: CirclePersonaProfile[];
  onAcceptCircleInvite: () => void;
  onDeferCircleInvite: () => void;
  // Chat & Call
  chatDrawerOpen: boolean;
  isInCall: boolean;
  onOpenLiveChat: () => void;
  onJoinVideoCall: () => void;
  onStartDirectChat: (uid: string, name: string, prompt?: string) => void;
  onPeekProfile: (profile: PublicProfile) => void;
  onSendTreatXp: (prof: PublicProfile, treat: 'coffee' | 'mango', message: string) => void;
  onOpenOnboardingInvite: () => void;
  // Notifications
  notifications: PortalNotification[];
  unreadCount: number;
  onMarkAllRead: () => void;
  onOpenNotification: (item: PortalNotification) => void;
  onOpenInbox: () => void;
  browserPush: NotificationsMenuProps['browserPush'];
  // Navigation & actions
  onSelectPrimaryTab: (tab: PrimaryTopTabSpec) => void;
  onSelectHomeOverview: () => void;
  onOpenDrawerPinned: () => void;
  onAutoOpenDrawer: () => void;
  onScheduleAutoCloseDrawer: () => void;
  onTriggerLogoPrideEgg: () => void;
  onOpenComposer: () => void;
  onOpenLoginModal: () => void;
  onOpenProfileSection: (
    section: 'overview' | 'saved' | 'settings',
    settingsTab?: 'profile' | 'content' | 'privacy',
  ) => void;
  onOpenSafetyQueue: () => void;
  onOpenQrApprove: () => void;
  onToggleTheme: () => void;
  onToggleAmbientAudio: () => void;
  ambientAudioActive: boolean;
  crittersVisible: boolean;
  onToggleCritters: () => void;
  smartAmbientEnabled: boolean;
  onToggleSmartAmbient: () => void;
  onOpenGovernance: (tab: 'triage' | 'simulation') => void;
  onSignOut: () => void;
  onDismissHolidayNotice: () => void;
  onOpenSpirituality: (mod: SpiritualityModuleId) => void;
}

/**
 * Single Primary Top Header Bar.
 * - Driven strictly by src/config/hubs.ts (5 global primary tabs: home, forum, video, news, games).
 * - Includes instant Region/Locale flip pill (IL he/RTL <-> US en/LTR).
 * - Uses useUIStore for mutually exclusive header dropdowns (chat, notifications, account).
 * - Uses logical CSS (start/end, ps/pe, text-start) and semantic CSS tokens.
 */
export function TopBar({
  activeTab,
  activeSubsite,
  activeHub,
  showHomeHubOverview,
  drawerOpen,
  theme,
  activeAmbiance,
  skinPrefs,
  resolvedSkin,
  activeSubsiteTheme,
  isPageScrolled,
  isActualFounder,
  rolePreview,
  onClearRolePreview,
  searchOpen,
  searchQuery,
  onSetSearchOpen,
  onSetSearchQuery,
  detectedCity,
  userCountry,
  userTimeZone,
  userLocale,
  gpsCoords,
  gpsBusy,
  pulseCompanionZone,
  traditionSettings,
  onTogglePrayerAlerts,
  onOpenSiddur,
  onOpenZmanim,
  onSelectLocationPreset,
  onRequestBrowserGps,
  onPulseEventsLoaded,
  onOpenElaboration,
  communityMembers,
  dynamicOnlineEntries,
  effectiveUid,
  effectiveProfile,
  isEffectivelySignedIn,
  hasAuthUser,
  isActualGlobalAdmin,
  canOpenGovernance,
  pendingReportsCount,
  blockedUsersCount,
  favoritePostIdsCount,
  simActiveProfileCount,
  circlePendingInvite,
  circleAcceptedFriends,
  onAcceptCircleInvite,
  onDeferCircleInvite,
  chatDrawerOpen,
  isInCall,
  onOpenLiveChat,
  onJoinVideoCall,
  onStartDirectChat,
  onPeekProfile,
  onSendTreatXp,
  onOpenOnboardingInvite,
  notifications,
  unreadCount,
  onMarkAllRead,
  onOpenNotification,
  onOpenInbox,
  browserPush,
  onSelectPrimaryTab,
  onSelectHomeOverview,
  onOpenDrawerPinned,
  onAutoOpenDrawer,
  onScheduleAutoCloseDrawer,
  onTriggerLogoPrideEgg,
  onOpenComposer,
  onOpenLoginModal,
  onOpenProfileSection,
  onOpenSafetyQueue,
  onOpenQrApprove,
  onToggleTheme,
  onToggleAmbientAudio,
  ambientAudioActive,
  crittersVisible,
  onToggleCritters,
  smartAmbientEnabled,
  onToggleSmartAmbient,
  onOpenGovernance,
  onSignOut,
  onDismissHolidayNotice,
}: TopBarProps) {
  const {
    region,
    dir,
    activeHub: activeGlobalHub,
    setActiveHub: setActiveGlobalHub,
    globalHubs,
  } = useLocale();
  const isEn = region.language === 'en';
  const {
    activePopup,
    desktopChatDocked,
    togglePopup,
    openPopup,
    closePopup,
    closeAllPopups,
  } = useUIStore();

  const logoClickTimestampsRef = useRef<number[]>([]);
  const messengerPopoverOpen = activePopup === 'chat';
  const accountMenuOpen = activePopup === 'account';
  const ActiveHubIcon = activeHub.icon;

  // Strictly 5 primary global pillars from src/config/hubs.ts: home, forum, video, news, games
  const topNavTabs: RadioTunerTab[] = useMemo(() => {
    return getPrimaryTopTabs(region).map((spec) => {
      const isActive =
        spec.targetKind === 'home_overview'
          ? activeTab === 'home' && showHomeHubOverview
          : spec.targetKind === 'shell_tab'
            ? activeTab === spec.shellTab
            : activeTab === 'home' && !showHomeHubOverview && activeSubsite === spec.subsite;
      return {
        id: spec.id,
        labelHe: spec.label,
        shortHe: spec.shortLabel,
        icon: spec.icon,
        active: isActive,
        onClick: () => onSelectPrimaryTab(spec),
      };
    });
  }, [region, activeTab, showHomeHubOverview, activeSubsite, onSelectPrimaryTab]);

  return (
    <>
      <header
        dir={dir}
        data-viewport-widget="single-primary-header"
        className="portal-top-header sticky top-0 z-[60] md:h-[60px] lg:h-[66px] bg-[var(--surface)] border-b border-[var(--border)] shadow-[0_2px_12px_rgba(7,19,16,0.08)]"
      >
        <div className="relative h-[56px] md:h-full max-w-[1920px] mx-auto px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          {/* Zone 1 (Start): Drawer Button + Brand Mark */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onMouseEnter={onAutoOpenDrawer}
              onMouseLeave={onScheduleAutoCloseDrawer}
              onClick={onOpenDrawerPinned}
              aria-label={isEn ? 'Open hubs navigation drawer' : 'פתח מגירת מתחמים ותתי-קטגוריות'}
              aria-expanded={drawerOpen}
              className={`min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:w-9 sm:h-9 rounded-full inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                showHomeHubOverview && activeTab === 'home' ? 'lg:hidden' : 'inline-flex'
              } ${
                drawerOpen
                  ? 'theme-accent-btn'
                  : 'bg-[var(--surface-muted)] border border-[var(--border)] shadow-xs text-[var(--text-primary)] hover:opacity-90'
              }`}
            >
              <Menu className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                const now = Date.now();
                const recent = [...logoClickTimestampsRef.current.filter((t) => now - t < 1500), now];
                logoClickTimestampsRef.current = recent;
                if (recent.length >= 3) {
                  logoClickTimestampsRef.current = [];
                  onTriggerLogoPrideEgg();
                  return;
                }
                onSelectHomeOverview();
              }}
              className="flex items-center gap-2 min-w-0 text-start shrink-0 group cursor-pointer"
              aria-label={`chatfxp · ${activeAmbiance.labelHe}`}
              title={`chatfxp · ${activeAmbiance.labelHe}`}
            >
              <ChatFxpMark
                skin={activeAmbiance}
                showCostume={skinPrefs.decorationsMode === 'festive' && !activeSubsiteTheme}
                className="w-9 h-9 lg:w-10 lg:h-10 shrink-0 transition-transform duration-200 group-hover:scale-105"
              />
              <span
                className="font-display text-[17px] lg:text-[19px] font-extrabold tracking-tight whitespace-nowrap hidden sm:inline transition-colors"
                style={{
                  color:
                    theme === 'dark'
                      ? activeAmbiance.logo.wordmarkTintDark
                      : activeAmbiance.logo.wordmarkTintLight,
                }}
              >
                chatfxp
              </span>
            </button>

            {activeTab === 'home' && !showHomeHubOverview && (
              <div className="hidden 2xl:flex items-center gap-1.5 min-w-0 shrink-0">
                <span className="text-xs font-bold text-[var(--accent)] inline-flex items-center gap-1">
                  <ActiveHubIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate max-w-[110px]">{activeHub.shortLabelHe}</span>
                </span>
                <button
                  type="button"
                  onClick={onSelectHomeOverview}
                  className="h-6 px-2 rounded-lg bg-[var(--surface-muted)] text-[11px] font-semibold text-[var(--accent)] hover:opacity-85 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowRight className="w-3 h-3" />
                  <span>{isEn ? 'Home' : 'ראשי'}</span>
                </button>
              </div>
            )}

            {isActualFounder && rolePreview && (
              <button
                type="button"
                onClick={onClearRolePreview}
                className="h-6 px-2 rounded-lg theme-gold-btn text-[11px] font-bold inline-flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer"
              >
                <span>{isEn ? 'Preview' : 'תצוגה'}: {rolePreview.role}</span>
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Zone 2 (Center): 5 Primary Global Pillar Tabs */}
          <RadioTunerNavBar
            tabs={topNavTabs}
            onAnyTabClicked={() => closeAllPopups()}
            className="hidden md:flex"
          />

          {/* Mobile Expandable Search Overlay */}
          {searchOpen && (
            <div className="sm:hidden fixed top-0 inset-x-0 z-50 h-[52px] px-2.5 bg-[var(--surface-elevated)] border-b border-[var(--border)] flex items-center gap-2 shadow-lg">
              <Search className="w-4 h-4 text-[var(--accent)] shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSetSearchQuery(e.target.value)}
                placeholder={isEn ? 'Search members or posts...' : `חפש חברים או פוסטים ב${activeHub.labelHe}...`}
                autoFocus
                className="flex-1 min-w-0 h-10 px-3 rounded-full bg-[var(--surface-muted)] border border-[var(--border)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={() => {
                  onSetSearchQuery('');
                  onSetSearchOpen(false);
                }}
                aria-label={isEn ? 'Close search' : 'סגור חיפוש'}
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--surface-muted)] shrink-0"
              >
                <X className="w-5 h-5" />
              </button>

              {(() => {
                const q = searchQuery.trim().toLowerCase().replace(/^@/, '');
                if (!q) return null;
                const matchedProfiles = communityMembers
                  .filter(
                    (m) =>
                      m.displayName.toLowerCase().includes(q) ||
                      m.handle.toLowerCase().includes(q) ||
                      m.city.toLowerCase().includes(q),
                  )
                  .slice(0, 6);
                if (matchedProfiles.length === 0) return null;
                return (
                  <div className="fixed top-[52px] inset-x-0 z-50 max-h-[85dvh] overflow-y-auto bg-[var(--surface-elevated)] border-b border-[var(--border)] shadow-2xl">
                    <div className="px-4 py-2 border-b border-[var(--border)] text-xs font-bold text-[var(--text-secondary)]">
                      {isEn ? 'Matching Profiles' : 'פרופילים תואמים'}
                    </div>
                    <div className="divide-y divide-[var(--border)]">
                      {matchedProfiles.map((member) => (
                        <button
                          key={member.uid}
                          type="button"
                          onClick={() => {
                            onPeekProfile(member);
                            onSetSearchOpen(false);
                          }}
                          className="w-full min-h-[52px] px-4 py-2.5 flex items-center gap-3 text-start hover:bg-[var(--surface-muted)]"
                        >
                          <UserAvatar src={member.avatarUrl} name={member.displayName} size="xs" />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                              {member.displayName}
                            </div>
                            <div className="text-xs text-[var(--text-secondary)] truncate">
                              @{member.handle} · {member.city}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Zone 3 (End): Region Pill + Pulse Chip + Friends + Create + Chat + Notifications + Account */}
          <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
            {/* Global Israeli Hub Selector (Hebrew-only UI) */}
            <label
              className="hidden sm:inline-flex h-8 ps-2 pe-1.5 rounded-full bg-[var(--surface-muted)] hover:opacity-90 border border-[var(--border)] text-[11px] font-bold text-[var(--text-primary)] items-center gap-1 shrink-0 cursor-pointer"
              title="בחר מוקד ישראלים בעולם"
            >
              <Globe className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
              <select
                aria-label="בחר מוקד ישראלי בעולם"
                value={activeGlobalHub}
                onChange={(e) => setActiveGlobalHub(e.target.value as typeof activeGlobalHub)}
                className="bg-transparent text-[11px] font-bold text-[var(--text-primary)] focus:outline-none cursor-pointer pe-1"
              >
                {globalHubs.map((hub) => (
                  <option key={hub.id} value={hub.id} className="bg-white dark:bg-[#0d1e19] text-slate-900 dark:text-white">
                    {hub.shortHe}
                  </option>
                ))}
              </select>
            </label>

            <div className="hidden xl:flex items-center shrink-0">
              <HeaderCompactPulseChip
                city={detectedCity}
                countryLabel={userCountry}
                userTimeZone={userTimeZone}
                userLocale={userLocale}
                coords={gpsCoords}
                travelZoneLabelHe={pulseCompanionZone.shortHe}
                travelZoneTimeZone={pulseCompanionZone.timeZone}
                travelZoneCoords={{ lat: pulseCompanionZone.lat, lng: pulseCompanionZone.lng }}
                compactOnScroll={isPageScrolled}
                gpsBusy={gpsBusy}
                traditionLevel={traditionSettings.traditionLevel}
                prayerAlertsEnabled={traditionSettings.prayerAlertsEnabled}
                onTogglePrayerAlerts={onTogglePrayerAlerts}
                onOpenSiddur={onOpenSiddur}
                onOpenZmanim={onOpenZmanim}
                onSelectLocationPreset={onSelectLocationPreset}
                onRequestBrowserGps={onRequestBrowserGps}
                onPulseEventsLoaded={onPulseEventsLoaded}
                onOpenElaboration={onOpenElaboration}
              />
            </div>

            <div className="hidden md:block shrink-0">
              <FriendsRequestsPopover
                realMembers={communityMembers}
                currentUserUid={effectiveUid}
                onOpenProfile={onPeekProfile}
                onSendTreat={onSendTreatXp}
                onOpenInviteModal={onOpenOnboardingInvite}
                circlePendingInvite={circlePendingInvite}
                circleAcceptedFriends={circleAcceptedFriends}
                onAcceptCircleInvite={onAcceptCircleInvite}
                onDeferCircleInvite={onDeferCircleInvite}
                onOpenCircleChat={onOpenLiveChat}
              />
            </div>

            {!searchOpen && (
              <button
                type="button"
                onClick={() => onSetSearchOpen(true)}
                aria-label={isEn ? 'Search' : 'חיפוש'}
                className="sm:hidden min-w-[44px] min-h-[44px] rounded-full bg-[var(--surface-muted)] border border-[var(--border)] flex items-center justify-center text-[var(--text-primary)]"
              >
                <Search className="w-5 h-5" />
              </button>
            )}

            {/* Quick Create (+) Button */}
            <button
              type="button"
              onClick={onOpenComposer}
              title={
                isEn
                  ? 'New Post'
                  : !showHomeHubOverview && activeSubsite === 'stage'
                    ? 'פרסם יצירה חדשה'
                    : 'פרסום חדש'
              }
              aria-label={isEn ? 'New Post' : 'פרסום חדש'}
              className="hidden md:inline-flex w-9 h-9 rounded-full bg-[var(--surface-muted)] hover:opacity-85 text-[var(--text-primary)] items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>

            {/* Chat & Video Popover Trigger */}
            <div className="hidden md:block relative">
              <button
                type="button"
                onClick={(e) => togglePopup('chat', e.currentTarget)}
                title={
                  isInCall
                    ? isEn ? 'Active video call & chat' : 'צ׳אט ושיחת וידאו פעילה'
                    : isEn ? 'Live chat & video rooms' : 'צ׳אט חי ושיחות וידאו'
                }
                aria-label={isEn ? 'Live chat and video' : 'צ׳אט חי ושיחות וידאו'}
                aria-expanded={messengerPopoverOpen}
                className={`relative h-9 px-2.5 rounded-full inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
                  messengerPopoverOpen || desktopChatDocked || chatDrawerOpen || isInCall
                    ? 'theme-accent-btn shadow-xs'
                    : 'bg-[var(--surface-muted)] hover:opacity-85 text-[var(--text-primary)]'
                }`}
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <Video className="w-3.5 h-3.5 shrink-0 opacity-90" />
                {isInCall && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-0.5 -end-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[var(--surface)] animate-pulse"
                  />
                )}
              </button>

              {messengerPopoverOpen && (
                <div
                  onMouseLeave={() => closePopup('chat')}
                  className="absolute end-0 top-12 z-50 w-80 max-w-[calc(100vw-24px)] max-h-[80dvh] flex flex-col rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] shadow-2xl overflow-hidden text-[var(--text-primary)]"
                >
                  <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <h3 className="font-display text-sm font-extrabold text-[var(--text-primary)]">
                        {isEn ? 'Chat & Video' : 'צ׳אט ווידאו'}
                      </h3>
                      <span className="text-[11px] font-semibold text-[var(--accent)]">
                        {dynamicOnlineEntries.length} {isEn ? 'online' : 'מחוברים עכשיו'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => closePopup('chat')}
                      aria-label={isEn ? 'Close chat menu' : 'סגור חלון צ׳אט ווידאו'}
                      className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] transition-colors shrink-0 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-2.5 border-b border-[var(--border)] bg-[var(--surface)]">
                    <button
                      type="button"
                      onClick={() => {
                        closePopup('chat');
                        onOpenLiveChat();
                      }}
                      className="h-9 px-2.5 rounded-xl bg-[var(--surface-elevated)] hover:bg-[var(--surface-muted)] border border-[var(--border)] text-xs font-bold text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                      <span>{isEn ? 'Open Live Chat' : 'פתח צ׳אט חי'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        closePopup('chat');
                        onJoinVideoCall();
                      }}
                      aria-pressed={isInCall}
                      className="h-9 px-2.5 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-opacity hover:opacity-90 cursor-pointer"
                    >
                      <Video className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isInCall
                          ? isEn ? 'In Video Call' : 'בווידאו חי'
                          : isEn ? 'Room Video' : 'וידאו בחדר'}
                      </span>
                    </button>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border)] p-1.5 pt-2">
                    {dynamicOnlineEntries.map((entry) => {
                      const member = entry.profile;
                      return (
                        <div
                          key={member.uid}
                          className="px-2 py-1.5 rounded-xl hover:bg-[var(--surface-muted)] flex items-center gap-2 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              closePopup('chat');
                              onPeekProfile(member);
                            }}
                            className="flex items-center gap-2.5 min-w-0 flex-1 text-start cursor-pointer"
                            title={member.displayName}
                          >
                            <div className="relative shrink-0">
                              <UserAvatar src={member.avatarUrl} name={member.displayName} size="sm" />
                              <span
                                aria-hidden="true"
                                className="absolute -bottom-0.5 -end-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[var(--surface-elevated)]"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                                  {member.displayName}
                                </span>
                                {entry.isCompanion && entry.badgeHe && (
                                  <span
                                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--theme-accent-text)' }}
                                    className="px-1.5 py-0.5 rounded text-[9px] font-semibold shrink-0"
                                  >
                                    {entry.badgeHe}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[var(--text-secondary)] truncate">
                                {entry.statusHe} · {member.city}
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              closePopup('chat');
                              onStartDirectChat(member.uid, member.displayName);
                            }}
                            aria-label={`${isEn ? 'Quick chat with' : 'צ׳אט מהיר עם'} ${member.displayName}`}
                            title={isEn ? 'Quick Chat' : 'צ׳אט מהיר'}
                            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--theme-accent-text)' }}
                            className="w-7 h-7 rounded-lg hover:opacity-85 flex items-center justify-center shrink-0 transition-opacity cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="p-2 border-t border-[var(--border)] bg-[var(--surface)]">
                    <button
                      type="button"
                      onClick={() => {
                        closePopup('chat');
                        onOpenLiveChat();
                      }}
                      className="w-full h-9 rounded-xl theme-accent-btn text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      {isEn
                        ? `Open Full Chat (${activeHub.shortLabelHe})`
                        : `פתח חלון צ׳אט מלא (${activeHub.shortLabelHe})`}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Single Canonical Notifications Menu */}
            <NotificationsMenu
              notifications={notifications}
              unreadCount={unreadCount}
              activeSubsite={activeSubsite}
              isInboxActive={activeTab === 'inbox'}
              onMarkAllRead={onMarkAllRead}
              onOpenNotification={onOpenNotification}
              onOpenInbox={onOpenInbox}
              browserPush={browserPush}
            />

            {/* Account Pill + Dropdown */}
            {isEffectivelySignedIn && effectiveProfile ? (
              <div className="hidden md:flex relative">
                <button
                  type="button"
                  onClick={(e) => togglePopup('account', e.currentTarget)}
                  aria-expanded={accountMenuOpen}
                  aria-label={isEn ? 'Account & Settings' : 'תפריט חשבון, פרופיל ועיצוב'}
                  title={effectiveProfile.displayName}
                  className="h-9 pe-2 ps-1 rounded-full bg-[var(--surface-muted)] hover:opacity-85 inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                >
                  <UserAvatar src={effectiveProfile.avatarUrl} name={effectiveProfile.displayName} size="xs" />
                  <span
                    title={effectiveProfile.displayName}
                    className="hidden min-[480px]:inline text-xs font-semibold text-[var(--text-primary)] truncate max-w-[110px] sm:max-w-[160px]"
                  >
                    {effectiveProfile.displayName}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[var(--text-secondary)] hidden min-[480px]:inline shrink-0" />
                </button>

                {accountMenuOpen && (
                  <div
                    onMouseLeave={() => closePopup('account')}
                    className="absolute end-0 top-12 z-[90] w-[288px] max-w-[calc(100vw-24px)] max-h-[calc(100dvh-112px)] overflow-y-auto overscroll-contain rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] shadow-[0_22px_54px_rgba(2,12,9,0.45)] p-2.5 space-y-1.5 text-[var(--text-primary)]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        closePopup('account');
                        onOpenProfileSection('overview');
                      }}
                      className="w-full p-2.5 rounded-xl bg-[var(--surface-muted)] hover:opacity-90 border border-[var(--border)] flex items-center gap-3 text-start transition-colors cursor-pointer"
                    >
                      <UserAvatar src={effectiveProfile.avatarUrl} name={effectiveProfile.displayName} size="sm" />
                      <div className="min-w-0">
                        <div className="text-[15px] font-bold text-[var(--text-primary)] truncate leading-tight">
                          {effectiveProfile.displayName}
                        </div>
                        <div dir="ltr" className="text-[12px] font-medium text-[var(--accent)] truncate text-start mt-0.5">
                          @{effectiveProfile.handle}
                        </div>
                      </div>
                    </button>

                    <div className="pt-1 space-y-0.5 text-[13.5px]">
                      <button
                        type="button"
                        onClick={() => {
                          closePopup('account');
                          onOpenProfileSection('overview');
                        }}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-3 font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                      >
                        <UserIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                        <span>{isEn ? 'My Profile' : 'הפרופיל שלי'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          closePopup('account');
                          onOpenProfileSection('saved');
                        }}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-3">
                          <Bookmark className="w-4 h-4 text-[var(--accent)] shrink-0" />
                          <span>{isEn ? 'Saved Posts' : 'פוסטים שמורים'}</span>
                        </span>
                        {favoritePostIdsCount > 0 && (
                          <span
                            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--theme-accent-text)' }}
                            className="px-2 py-0.5 rounded-full font-mono text-[11px] font-bold"
                          >
                            {favoritePostIdsCount}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          closePopup('account');
                          onOpenProfileSection('settings', 'content');
                        }}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-3 font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                      >
                        <Tag className="w-4 h-4 text-[var(--accent)] shrink-0" />
                        <span>{isEn ? 'Interests & Tags' : 'התאם תחומי עניין ותגיות'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          closePopup('account');
                          onOpenProfileSection('settings', 'profile');
                        }}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-3 font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                      >
                        <SlidersHorizontal className="w-4 h-4 text-[var(--accent)] shrink-0" />
                        <span>{isEn ? 'Settings & Privacy' : 'הגדרות ופרטיות'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          closePopup('account');
                          onOpenSafetyQueue();
                        }}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-3">
                          <Shield className="w-4 h-4 text-[var(--accent)] shrink-0" />
                          <span>
                            {isActualGlobalAdmin
                              ? isEn ? 'Safety & Moderation Queue' : 'תור בדיקת דיווחים ובטיחות'
                              : isEn ? 'Safety & Blocked Users' : 'בטיחות ומשתמשים חסומים'}
                          </span>
                        </span>
                        {isActualGlobalAdmin && pendingReportsCount > 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-mono font-bold">
                            {pendingReportsCount}
                          </span>
                        ) : blockedUsersCount > 0 ? (
                          <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                            {blockedUsersCount}
                          </span>
                        ) : null}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          closePopup('account');
                          onOpenQrApprove();
                        }}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-3 font-semibold text-[var(--accent)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                      >
                        <QrCode className="w-4 h-4 shrink-0" />
                        <span>{isEn ? 'Approve Desktop QR Login' : 'אשר כניסה למחשב (QR)'}</span>
                      </button>

                      <div className="my-1.5 border-t border-[var(--border)]" />

                      <button
                        type="button"
                        onClick={onToggleTheme}
                        role="switch"
                        aria-checked={theme === 'dark'}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-3">
                          {theme === 'dark' ? (
                            <Moon className="w-4 h-4 text-[#f5c451] shrink-0" />
                          ) : (
                            <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                          )}
                          <span>{isEn ? 'Dark Mode' : 'מצב כהה'}</span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                            theme === 'dark' ? 'bg-emerald-500 justify-start' : 'bg-slate-400/70 justify-end'
                          }`}
                        >
                          <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          closePopup('account');
                          openPopup('themes');
                        }}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-3 min-w-0">
                          <Palette className="w-4 h-4 text-[var(--accent)] shrink-0" />
                          <span className="truncate">{isEn ? 'Themes & Skins' : 'ערכות עיצוב ותלבושות'}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-[var(--surface-muted)] text-[var(--text-secondary)] shrink-0 max-w-[110px]">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: activeAmbiance.swatchPrimary }}
                          />
                          <span className="truncate">{activeAmbiance.labelHe}</span>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={onToggleAmbientAudio}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-3">
                          {ambientAudioActive ? (
                            <Volume2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                          ) : (
                            <VolumeX className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                          )}
                          <span>{isEn ? 'Ambient Nature Audio' : 'צלילי טבע ברקע'}</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                            ambientAudioActive
                              ? 'bg-[var(--accent-soft)] border-[var(--accent)]/35 text-[var(--theme-accent-text)]'
                              : 'bg-[var(--surface-muted)] border-[var(--border)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {ambientAudioActive ? (isEn ? 'On' : 'פועל') : (isEn ? 'Off' : 'כבוי')}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={onToggleCritters}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-3">
                          <Trees
                            className={`w-4 h-4 shrink-0 ${
                              crittersVisible ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                            }`}
                          />
                          <span>{isEn ? 'Companion Pet' : 'החבר הקטן שלי'}</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                            crittersVisible
                              ? 'bg-[var(--accent-soft)] border-[var(--accent)]/35 text-[var(--theme-accent-text)]'
                              : 'bg-[var(--surface-muted)] border-[var(--border)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {crittersVisible ? (isEn ? 'Shown' : 'מוצג') : (isEn ? 'Hidden' : 'מוסתר')}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={onToggleSmartAmbient}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-3">
                          <Sparkles
                            className={`w-4 h-4 shrink-0 ${
                              smartAmbientEnabled ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                            }`}
                          />
                          <span>{isEn ? 'Smart Ambient Sky' : 'חלון אווירה חכם'}</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                            smartAmbientEnabled
                              ? 'bg-[var(--accent-soft)] border-[var(--accent)]/35 text-[var(--theme-accent-text)]'
                              : 'bg-[var(--surface-muted)] border-[var(--border)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {smartAmbientEnabled ? (isEn ? 'On' : 'פועל') : (isEn ? 'Off' : 'כבוי')}
                        </span>
                      </button>

                      {hasAuthUser && canOpenGovernance && (
                        <>
                          <div className="my-1.5 border-t border-[var(--border)]" />
                          <button
                            type="button"
                            onClick={() => {
                              closePopup('account');
                              onOpenGovernance('triage');
                            }}
                            className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-3 font-semibold text-[var(--text-primary)] bg-amber-500/12 hover:bg-amber-500/20 border border-amber-500/25 transition-colors cursor-pointer"
                          >
                            <Crown className="w-4 h-4 text-[#d9a441] shrink-0" />
                            <span>{isEn ? 'Community Governance' : 'מרכז ניהול הקהילה'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              closePopup('account');
                              onOpenGovernance('simulation');
                            }}
                            className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 font-semibold text-[var(--accent)] bg-[var(--accent-soft)] hover:opacity-90 border border-[var(--accent)]/25 transition-colors cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-2.5">
                              <Users className="w-4 h-4 shrink-0" />
                              <span>{isEn ? 'Hubs & Personas' : 'ניהול קהילות ומדורים'}</span>
                            </span>
                            <span className="text-[11px] font-mono">{simActiveProfileCount}/50</span>
                          </button>
                        </>
                      )}

                      <div className="pt-1.5 mt-1.5 border-t border-[var(--border)]">
                        <button
                          type="button"
                          onClick={() => {
                            closePopup('account');
                            onSignOut();
                          }}
                          className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-3 font-bold text-rose-600 dark:text-[#ff7e7e] hover:bg-rose-500/15 transition-colors cursor-pointer"
                        >
                          <LogOut className="w-4 h-4 shrink-0" />
                          <span>{isEn ? 'Sign Out' : 'התנתק'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label={theme === 'dark' ? 'Light mode' : 'Dark mode'}
                  className="md:hidden w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
                >
                  <span key={theme} className="sun-moon-morph inline-flex">
                    {theme === 'dark' ? (
                      <Moon className="w-4 h-4 text-[#e2b35b]" />
                    ) : (
                      <Sun className="w-4 h-4 text-amber-500" />
                    )}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onOpenLoginModal}
                  className="h-8 px-3.5 rounded-xl theme-gold-btn text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Sign In' : 'כניסה'}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile & Tablet Swipeable 5-Tab Top Navigation Strip */}
        <div className="md:hidden h-[42px] border-t border-[var(--border)] px-1 flex items-center">
          <RadioTunerNavBar
            tabs={topNavTabs}
            compact
            onAnyTabClicked={() => closeAllPopups()}
          />
        </div>
        {skinPrefs.decorationsMode === 'festive' && (
          <TopBarStringLights
            skin={activeAmbiance}
            isDark={theme === 'dark'}
            softened={Boolean(activeSubsiteTheme)}
          />
        )}
      </header>

      {/* Compact Auto-Holiday Arrival Greeting Bar */}
      {resolvedSkin.isAutoHolidayApplied &&
        resolvedSkin.activeHoliday &&
        skinPrefs.dismissedHolidayKey !== resolvedSkin.activeHoliday.key &&
        !activeSubsiteTheme && (
          <div dir={dir} className="relative z-[30] max-w-[1440px] mx-auto px-3 sm:px-5 pt-2.5">
            <div className="milk-glass-surface rounded-2xl px-3.5 py-2 flex items-center justify-between gap-2.5 text-xs border border-[var(--border)] shadow-sm">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles
                  className="w-4 h-4 shrink-0"
                  style={{ color: activeAmbiance.swatchPrimary }}
                />
                <span className="font-semibold text-[var(--text-primary)] truncate">
                  {resolvedSkin.activeHoliday.greetingHe}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openPopup('themes')}
                  className="h-7 px-2.5 rounded-xl theme-accent-btn text-[11px] font-bold whitespace-nowrap transition-opacity hover:opacity-90 cursor-pointer"
                >
                  {isEn ? 'Change Theme' : 'החלף עיצוב'}
                </button>
                <button
                  type="button"
                  onClick={onDismissHolidayNotice}
                  aria-label={isEn ? 'Dismiss holiday greeting' : 'סגור הודעת חג'}
                  className="w-7 h-7 rounded-xl inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
    </>
  );
}
