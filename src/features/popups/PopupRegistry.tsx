import { ContextMediaDock, type MediaPlaybackStatus } from '../../components/ContextMediaDock';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { PetCompanionPopover } from '../../components/PetCompanionPopover';
import { SkinStudioModal } from '../../components/SkinStudioModal';
import { useUIStore } from '../../core/store/useUIStore';
import { AmbientSoundPopover, type AmbientNatureController } from '../audio/AmbientSoundControl';
import { BottomInfoPanels, type BottomInfoPopupKind } from './BottomInfoPanels';
import type { DockTriggerRefs } from './dockRefs';
import type {
  AmbianceThemeId,
  ResolvedSkinState,
  SkinUserPrefs,
} from '../../config/ambianceThemes';
import type { MusicMoodCue } from '../../hooks/useLivingProfile';
import type { LocationPreset } from '../../services/locationService';
import type { ContextMediaSetting, SubsiteId } from '../../types/portal';
import type { CompanionPetId } from '../../utils/petCompanion';

export interface PopupRegistryProps {
  dockRefs: DockTriggerRefs;
  ambientNature: AmbientNatureController;
  // News / Weather / Calendar callbacks
  onStartTopicFromHeadline: (headline: string, url: string) => void;
  onSelectLocationPreset: (preset: LocationPreset) => void;
  onRequestBrowserGps: () => void;
  // Pet companion state
  petId: CompanionPetId;
  crittersVisible: boolean;
  petCombo: number;
  onSelectPet: (petId: CompanionPetId) => void;
  onTogglePetVisible: () => void;
  onThrowTreat: (treat: 'mango' | 'toy') => void;
  // Music player (single persistent instance)
  activeSubsite: SubsiteId;
  activeRoomId: string | null;
  chatOpen: boolean;
  contextMediaSettings: readonly ContextMediaSetting[];
  musicMoodCue?: MusicMoodCue;
  dockExternalRequest: { url: string; title?: string; nonce: number } | null;
  canManageContextMedia: boolean;
  onOpenContextMediaEditor: () => void;
  onPlaybackStatusChange: (status: MediaPlaybackStatus) => void;
  dockOpenSignal: number;
  dockStopSignal: number;
  dockTogglePlaySignal: number;
  // Skin Studio state
  ambianceId: AmbianceThemeId;
  skinPrefs: SkinUserPrefs;
  resolvedSkin: ResolvedSkinState;
  theme: 'light' | 'dark';
  milkGlassEnabled: boolean;
  mediaPlayback: MediaPlaybackStatus;
  onSelectSkin: (id: AmbianceThemeId) => void;
  onResetSkinToAutoOrDefault: () => void;
  onToggleAutoHoliday: () => void;
  onToggleDecorationsMode: () => void;
  onSetTheme: (theme: 'light' | 'dark') => void;
  onToggleMilkGlass: () => void;
  onStopMedia: () => void;
}

function isBottomInfoKind(id: string | null): id is BottomInfoPopupKind {
  return id === 'stocks' || id === 'news' || id === 'weather' || id === 'calendar';
}

/**
 * Single Source of Truth PopupRegistry controlled by useUIStore.
 * Guarantees strictly ONE bottom-dock popup is visible at a time,
 * anchored directly above its trigger button, with ZERO background blur.
 */
export function PopupRegistry({
  dockRefs,
  ambientNature,
  onStartTopicFromHeadline,
  onSelectLocationPreset,
  onRequestBrowserGps,
  petId,
  crittersVisible,
  petCombo,
  onSelectPet,
  onTogglePetVisible,
  onThrowTreat,
  activeSubsite,
  activeRoomId,
  chatOpen,
  contextMediaSettings,
  musicMoodCue,
  dockExternalRequest,
  canManageContextMedia,
  onOpenContextMediaEditor,
  onPlaybackStatusChange,
  dockOpenSignal,
  dockStopSignal,
  dockTogglePlaySignal,
  ambianceId,
  skinPrefs,
  resolvedSkin,
  theme,
  milkGlassEnabled,
  mediaPlayback,
  onSelectSkin,
  onResetSkinToAutoOrDefault,
  onToggleAutoHoliday,
  onToggleDecorationsMode,
  onSetTheme,
  onToggleMilkGlass,
  onStopMedia,
}: PopupRegistryProps) {
  const { activePopup, popupAnchorEl, openPopup, closeAllPopups } = useUIStore();

  const resolvedInfoAnchor =
    popupAnchorEl ??
    (activePopup === 'stocks'
      ? dockRefs.stocks.current
      : activePopup === 'news'
        ? dockRefs.news.current
        : activePopup === 'weather'
          ? dockRefs.weather.current
          : activePopup === 'calendar'
            ? dockRefs.calendar.current
            : null);

  const musicAnchor =
    dockRefs.music.current && dockRefs.music.current.offsetParent !== null
      ? dockRefs.music.current
      : dockRefs.mobileMusic.current;

  return (
    <>
      {/* 1. Focused Live Info Popups: stocks | news | weather | calendar */}
      <BottomInfoPanels
        activeKind={isBottomInfoKind(activePopup) ? activePopup : null}
        anchorEl={resolvedInfoAnchor}
        onClose={closeAllPopups}
        onStartTopicFromHeadline={onStartTopicFromHeadline}
        onSelectLocationPreset={onSelectLocationPreset}
        onRequestBrowserGps={onRequestBrowserGps}
      />

      {/* 2. Unified Ambient Nature Sounds Popover */}
      <AmbientSoundPopover
        open={activePopup === 'sounds'}
        anchorEl={popupAnchorEl ?? dockRefs.sounds.current}
        onClose={closeAllPopups}
        ambient={ambientNature}
      />

      {/* 3. Companion Pet Popover */}
      <PetCompanionPopover
        open={activePopup === 'pet'}
        onClose={closeAllPopups}
        anchorEl={popupAnchorEl ?? dockRefs.pet.current}
        petId={petId}
        onSelectPet={onSelectPet}
        petVisible={crittersVisible}
        onTogglePetVisible={onTogglePetVisible}
        onThrowTreat={onThrowTreat}
        comboCount={petCombo}
      />

      {/* 4. Skins & Themes Studio Popover */}
      <SkinStudioModal
        open={activePopup === 'themes'}
        onClose={closeAllPopups}
        anchorEl={popupAnchorEl ?? dockRefs.themes.current}
        activeSkinId={ambianceId}
        manualSkinId={skinPrefs.manualSkinId}
        activeHoliday={resolvedSkin.activeHoliday}
        isAutoHolidayApplied={resolvedSkin.isAutoHolidayApplied}
        autoHolidayEnabled={skinPrefs.autoHolidayEnabled}
        decorationsMode={skinPrefs.decorationsMode}
        theme={theme}
        milkGlassEnabled={milkGlassEnabled}
        mediaPlaying={mediaPlayback.isPlaying}
        mediaTitleHe={mediaPlayback.titleHe}
        onSelectSkin={onSelectSkin}
        onResetToAutoOrDefault={onResetSkinToAutoOrDefault}
        onToggleAutoHoliday={onToggleAutoHoliday}
        onToggleDecorationsMode={onToggleDecorationsMode}
        onSetTheme={onSetTheme}
        onToggleMilkGlass={onToggleMilkGlass}
        onStopMedia={onStopMedia}
      />

      {/* 5. Single Persistent DJ / Radio / Megamix Player (stays mounted so audio never drops) */}
      <ErrorBoundary compact fallbackTitle="שגיאה בנגן המדיה">
        <ContextMediaDock
          activeSubsite={activeSubsite}
          activeRoomId={activeRoomId}
          chatOpen={chatOpen}
          dbSettings={contextMediaSettings}
          musicMoodCue={musicMoodCue}
          externalRequest={dockExternalRequest}
          canManageContextMedia={canManageContextMedia}
          onOpenContextMediaEditor={onOpenContextMediaEditor}
          onPlaybackStatusChange={onPlaybackStatusChange}
          panelOpen={activePopup === 'music'}
          onRequestPanelOpen={(open) =>
            open ? openPopup('music', musicAnchor) : closeAllPopups()
          }
          anchorEl={musicAnchor}
          openSignalNonce={dockOpenSignal}
          stopSignalNonce={dockStopSignal}
          togglePlaySignalNonce={dockTogglePlaySignal}
          chromeHidden={false}
        />
      </ErrorBoundary>
    </>
  );
}
