import { LeftRail } from '../navigation/LeftRail';
import { MobileNav } from '../navigation/MobileNav';
import { TopBar } from '../navigation/TopBar';
import { BottomDock } from '../popups/BottomDock';
import { PopupRegistry } from '../popups/PopupRegistry';
import { emitPetPlayToss } from '../../utils/petCompanion';
import type { PortalWorkspace } from './usePortalWorkspace';

/**
 * Connects PortalWorkspace state into TopBar's explicit prop contract.
 */
export function PortalTopBar({ ws }: { ws: PortalWorkspace }) {
  return (
    <TopBar
      activeTab={ws.activeTab}
      activeSubsite={ws.activeSubsite}
      activeHub={ws.activeHub}
      showHomeHubOverview={ws.showHomeHubOverview}
      drawerOpen={ws.drawerOpen}
      theme={ws.theme}
      activeAmbiance={ws.activeAmbiance}
      skinPrefs={ws.skinPrefs}
      resolvedSkin={ws.resolvedSkin}
      activeSubsiteTheme={ws.activeSubsiteTheme}
      isPageScrolled={ws.isPageScrolled}
      isActualFounder={ws.isActualFounder}
      rolePreview={ws.rolePreview}
      onClearRolePreview={() => ws.setRolePreview(null)}
      searchOpen={ws.searchOpen}
      searchQuery={ws.searchQuery}
      onSetSearchOpen={ws.setSearchOpen}
      onSetSearchQuery={ws.setSearchQuery}
      detectedCity={ws.detectedCity}
      userCountry={ws.userLocation.country}
      userTimeZone={ws.userLocation.timeZone}
      userLocale={ws.userLocation.locale}
      gpsCoords={ws.gpsCoords}
      gpsBusy={ws.userLocation.gpsBusy}
      pulseCompanionZone={ws.pulseCompanionZone}
      traditionSettings={ws.traditionSettings}
      onTogglePrayerAlerts={ws.handleTogglePrayerAlerts}
      onOpenSiddur={(ctx) =>
        ws.handleOpenSpirituality('tradition', ctx ? { prayerContext: ctx } : undefined)
      }
      onOpenZmanim={() => ws.handleOpenSpirituality('tradition', { utilitySection: 'shabbat' })}
      onSelectLocationPreset={ws.handleSelectLocationPreset}
      onRequestBrowserGps={ws.requestBrowserLocation}
      onPulseEventsLoaded={ws.setPulseHotEvents}
      onOpenElaboration={ws.openElaboration}
      communityMembers={ws.communityMembers}
      dynamicOnlineEntries={ws.dynamicOnlineEntries}
      effectiveUid={ws.effectiveUid}
      effectiveProfile={ws.effectiveProfile}
      isEffectivelySignedIn={ws.isEffectivelySignedIn}
      hasAuthUser={Boolean(ws.authUser)}
      isActualGlobalAdmin={ws.isActualGlobalAdmin}
      canOpenGovernance={ws.canOpenGovernance}
      pendingReportsCount={ws.communitySafety.pendingReportsCount}
      blockedUsersCount={ws.communitySafety.blockedUsers.length}
      favoritePostIdsCount={ws.favoritePostIds.size}
      simActiveProfileCount={ws.simState.activeProfileIds.length}
      circlePendingInvite={ws.socialCircle.pendingInvite}
      circleAcceptedFriends={ws.socialCircle.acceptedProfiles}
      onAcceptCircleInvite={ws.socialCircle.acceptFriendRequest}
      onDeferCircleInvite={ws.socialCircle.deferFriendRequest}
      chatDrawerOpen={ws.chatDrawerOpen}
      isInCall={ws.callState.isInCall}
      onOpenLiveChat={ws.handleOpenLiveChat}
      onJoinVideoCall={ws.handleJoinTopBarVideoCall}
      onStartDirectChat={(uid, name, prompt) => void ws.handleStartDirectChat(uid, name, prompt)}
      onPeekProfile={ws.setPeekProfile}
      onSendTreatXp={ws.handleSendTreatXp}
      onOpenOnboardingInvite={() => ws.setOnboardingOpen(true)}
      notifications={ws.notifications}
      unreadCount={ws.unreadCount}
      onMarkAllRead={ws.markAllRead}
      onOpenNotification={ws.handleOpenNotification}
      onOpenInbox={ws.handleOpenInbox}
      browserPush={ws.browserPush}
      onSelectPrimaryTab={ws.handleSelectPrimaryTab}
      onSelectHomeOverview={ws.handleSelectHomeOverview}
      onOpenDrawerPinned={ws.handleOpenDrawerPinned}
      onAutoOpenDrawer={ws.handleAutoOpenDrawer}
      onScheduleAutoCloseDrawer={ws.handleScheduleAutoCloseDrawer}
      onTriggerLogoPrideEgg={ws.handleTriggerLogoPrideEgg}
      onOpenComposer={ws.handleOpenComposer}
      onOpenLoginModal={() => ws.setLoginV3ModalOpen(true)}
      onOpenProfileSection={ws.openProfileSection}
      onOpenSafetyQueue={ws.handleOpenSafetyQueue}
      onOpenQrApprove={() => ws.setQrApproveModalOpen(true)}
      onToggleTheme={ws.handleToggleTheme}
      onToggleAmbientAudio={ws.handleToggleAmbientAudio}
      ambientAudioActive={ws.ambientNature.anyActive}
      crittersVisible={ws.crittersVisible}
      onToggleCritters={ws.handleToggleCritters}
      smartAmbientEnabled={ws.smartAmbient.enabled}
      onToggleSmartAmbient={ws.handleToggleSmartAmbient}
      onOpenGovernance={ws.handleOpenGovernanceTab}
      onSignOut={() => void ws.handleSignOut()}
      onDismissHolidayNotice={ws.handleDismissHolidayNotice}
      onOpenSpirituality={(mod) => ws.handleOpenSpirituality(mod)}
    />
  );
}

/**
 * Connects PortalWorkspace state into LeftRail and MobileNav.
 */
export function PortalNavigationRails({ ws }: { ws: PortalWorkspace }) {
  return (
    <>
      <LeftRail
        open={ws.drawerOpen}
        pinned={ws.drawerPinned}
        activeSubsite={ws.activeSubsite}
        isHomeHubOpen={ws.showHomeHubOverview}
        customDomains={ws.customDomains}
        activeInterestId={ws.activeInterestId}
        pinnedInterests={ws.pinnedInterests}
        travelZoneId={ws.travelZoneId}
        onClose={ws.handleCloseDrawer}
        onTogglePin={() => ws.setDrawerPinned((p) => !p)}
        onDrawerMouseEnter={ws.clearDrawerHoverTimer}
        onDrawerMouseLeave={ws.handleScheduleAutoCloseDrawer}
        onSelectHub={ws.handleSelectHub}
        onSelectSubItem={ws.handleSelectDrawerSubItem}
        onSelectHomeOverview={ws.handleSelectHomeOverview}
        onSelectInterest={ws.handleSelectInterest}
        onTogglePinInterest={ws.handleTogglePinInterest}
        onSelectTravelZone={ws.handleSelectTravelZone}
        onOpenHoroscope={() => ws.handleOpenSpirituality('horoscope')}
        onOpenTradition={() =>
          ws.handleOpenSpirituality('tradition', { utilitySection: 'shabbat' })
        }
        onOpenMysticTools={() => ws.handleOpenSpirituality('mystic_tools')}
        onOpenAirportLoad={() =>
          ws.handleOpenSpirituality('mystic_tools', { utilitySection: 'airport' })
        }
        activeSpiritualityModule={ws.activeTab === 'spirituality' ? ws.spiritualityModule : null}
        traditionLevel={ws.traditionSettings.traditionLevel}
      />

      <MobileNav
        activeTab={ws.activeTab}
        activeHub={ws.activeHub}
        showHomeHubOverview={ws.showHomeHubOverview}
        mediaPlayback={ws.mediaPlayback}
        mobileMusicBtnRef={ws.dockRefs.mobileMusic}
        isEffectivelySignedIn={ws.isEffectivelySignedIn}
        effectiveProfile={ws.effectiveProfile}
        ambientAudioActive={ws.ambientNature.anyActive}
        petId={ws.petId}
        theme={ws.theme}
        onSelectHome={ws.handleMobileSelectHome}
        onSelectInbox={ws.handleOpenInbox}
        onOpenComposer={ws.handleOpenComposer}
        onOpenProfile={() => ws.openProfileSection('overview')}
        onOpenMobileChat={() => ws.setChatDrawerOpen(true)}
        onToggleAmbientAudio={ws.handleToggleAmbientAudio}
        onToggleTheme={ws.handleToggleTheme}
        onOpenHubsDrawer={ws.handleOpenDrawerPinned}
      />
    </>
  );
}

/**
 * Connects PortalWorkspace state into BottomDock and the Single-Source-of-Truth PopupRegistry.
 */
export function PortalBottomChrome({ ws }: { ws: PortalWorkspace }) {
  return (
    <>
      <BottomDock
        activeSubsite={ws.activeSubsite}
        pulseHotEvents={ws.pulseHotEvents}
        isPageScrolled={ws.isPageScrolled}
        milkGlassEnabled={ws.milkGlassEnabled}
        mediaPlayback={ws.mediaPlayback}
        ambientNature={ws.ambientNature}
        petId={ws.petId}
        crittersVisible={ws.crittersVisible}
        activeAmbiance={ws.activeAmbiance}
        dockRefs={ws.dockRefs}
        onStartTopicFromHeadline={ws.handleStartTopicFromHeadline}
        onToggleMusicPlay={() => ws.setDockTogglePlaySignal((n) => n + 1)}
      />

      <PopupRegistry
        dockRefs={ws.dockRefs}
        ambientNature={ws.ambientNature}
        onStartTopicFromHeadline={ws.handleStartTopicFromHeadline}
        onSelectLocationPreset={ws.handleSelectLocationPreset}
        onRequestBrowserGps={ws.requestBrowserLocation}
        petId={ws.petId}
        crittersVisible={ws.crittersVisible}
        petCombo={ws.petCombo}
        onSelectPet={ws.handleSelectPet}
        onTogglePetVisible={ws.handleToggleCritters}
        onThrowTreat={(treat) => emitPetPlayToss(treat)}
        activeSubsite={ws.activeSubsite}
        activeRoomId={ws.activeRoomId}
        chatOpen={ws.chatDrawerOpen || ws.desktopChatDocked}
        contextMediaSettings={ws.contextMediaSettings}
        musicMoodCue={ws.livingProfile.musicMoodCue}
        dockExternalRequest={ws.dockExternalRequest}
        canManageContextMedia={ws.canManageContextMedia}
        onOpenContextMediaEditor={() => ws.setContextMediaModalOpen(true)}
        onPlaybackStatusChange={ws.setMediaPlayback}
        dockOpenSignal={ws.dockOpenSignal}
        dockStopSignal={ws.dockStopSignal}
        dockTogglePlaySignal={ws.dockTogglePlaySignal}
        ambianceId={ws.ambianceId}
        skinPrefs={ws.skinPrefs}
        resolvedSkin={ws.resolvedSkin}
        theme={ws.theme}
        milkGlassEnabled={ws.milkGlassEnabled}
        mediaPlayback={ws.mediaPlayback}
        onSelectSkin={ws.handleSelectSkin}
        onResetSkinToAutoOrDefault={ws.handleResetSkinToAutoOrDefault}
        onToggleAutoHoliday={ws.handleToggleAutoHoliday}
        onToggleDecorationsMode={ws.handleToggleDecorationsMode}
        onSetTheme={ws.setTheme}
        onToggleMilkGlass={ws.handleToggleMilkGlass}
        onStopMedia={() => ws.setDockStopSignal((n) => n + 1)}
      />
    </>
  );
}
