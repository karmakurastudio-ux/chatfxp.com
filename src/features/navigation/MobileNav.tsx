import type { MutableRefObject } from 'react';
import {
  Globe,
  Headphones,
  Home,
  Inbox,
  Menu,
  MessageCircle,
  Moon,
  MoreHorizontal,
  Plus,
  Sun,
  Trees,
  User as UserIcon,
  Volume2,
  X,
} from 'lucide-react';
import { PWAInstallButton } from '../../components/PWAInstallButton';
import { UserAvatar } from '../../components/PortalLogo';
import type { PortalHubSpec } from '../../config/portalHubs';
import { useLocale } from '../../core/locale/LocaleContext';
import type { ShellTabId } from '../../core/routing/usePortalRouter';
import { useUIStore } from '../../core/store/useUIStore';
import type { PublicProfile } from '../../types/portal';
import { COMPANION_PET_BY_ID, type CompanionPetId } from '../../utils/petCompanion';

export interface MobileNavProps {
  activeTab: ShellTabId;
  activeHub: PortalHubSpec;
  showHomeHubOverview: boolean;
  mediaPlayback: { isPlaying: boolean; titleHe: string };
  mobileMusicBtnRef: MutableRefObject<HTMLButtonElement | null>;
  isEffectivelySignedIn: boolean;
  effectiveProfile: PublicProfile | null;
  ambientAudioActive: boolean;
  petId: CompanionPetId;
  theme: 'light' | 'dark';
  onSelectHome: () => void;
  onSelectInbox: () => void;
  onOpenComposer: () => void;
  onOpenProfile: () => void;
  onOpenMobileChat: () => void;
  onToggleAmbientAudio: () => void;
  onToggleTheme: () => void;
  onOpenHubsDrawer: () => void;
}

/**
 * Mobile 5-target Bottom Tab Bar + Unified "More" Sheet.
 * Driven by useUIStore ('mobile_more') and unified ambientNature audio.
 */
export function MobileNav({
  activeTab,
  activeHub,
  showHomeHubOverview,
  mediaPlayback,
  mobileMusicBtnRef,
  isEffectivelySignedIn,
  effectiveProfile,
  ambientAudioActive,
  petId,
  theme,
  onSelectHome,
  onSelectInbox,
  onOpenComposer,
  onOpenProfile,
  onOpenMobileChat,
  onToggleAmbientAudio,
  onToggleTheme,
  onOpenHubsDrawer,
}: MobileNavProps) {
  const {
    region,
    dir,
    activeHub: activeGlobalHub,
    setActiveHub: setActiveGlobalHub,
    globalHubs,
  } = useLocale();
  const isEn = region.language === 'en';
  const { activePopup, togglePopup, openPopup, closePopup } = useUIStore();
  const mobileMoreOpen = activePopup === 'mobile_more';

  return (
    <>
      <nav
        dir={dir}
        data-bottom-dock="mobile"
        aria-label={isEn ? 'Bottom navigation' : 'ניווט תחתון'}
        className="mobile-thumb-nav md:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--surface)] border-t border-[var(--border)] shadow-[0_-6px_22px_rgba(7,19,16,0.12)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 items-center h-14 px-1.5 gap-1">
          <button
            type="button"
            onClick={() => {
              closePopup('mobile_more');
              onSelectHome();
            }}
            aria-current={activeTab === 'home' ? 'page' : undefined}
            className={`min-h-[44px] min-w-[44px] py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'home'
                ? 'theme-accent-soft font-bold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Home className="w-[19px] h-[19px]" />
            <span className="text-[11px] leading-none whitespace-nowrap">
              {isEn ? 'Home' : 'בית'}
            </span>
          </button>

          <button
            type="button"
            data-mail-mobile-btn="1"
            onClick={() => {
              closePopup('mobile_more');
              onSelectInbox();
            }}
            aria-current={activeTab === 'inbox' ? 'page' : undefined}
            className={`min-h-[44px] min-w-[44px] py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 relative transition-colors ${
              activeTab === 'inbox'
                ? 'theme-accent-soft font-bold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Inbox className="w-[19px] h-[19px]" />
            <span className="text-[11px] leading-none whitespace-nowrap">
              {isEn ? 'Inbox' : 'דואר'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              closePopup('mobile_more');
              onOpenComposer();
            }}
            aria-label={isEn ? 'Create new post' : `פרסום חדש ב${showHomeHubOverview ? 'פורומים' : activeHub.labelHe}`}
            className="min-h-[44px] min-w-[44px] flex flex-col items-center justify-center"
          >
            <span className="w-11 h-10 rounded-2xl theme-accent-btn flex items-center justify-center shadow-md active:scale-95 transition-transform">
              <Plus className="w-5 h-5" />
            </span>
          </button>

          <button
            ref={mobileMusicBtnRef}
            type="button"
            data-bird-perch="music"
            data-dock-popover-trigger="music"
            onClick={(e) => togglePopup('music', e.currentTarget)}
            aria-label={
              mediaPlayback.isPlaying && mediaPlayback.titleHe
                ? `${isEn ? 'Playing' : 'נגן פועל'}: ${mediaPlayback.titleHe}`
                : isEn ? 'Open Music Player' : 'פתח נגן מוזיקה'
            }
            aria-pressed={activePopup === 'music'}
            className={`min-h-[44px] min-w-[44px] py-1 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors overflow-hidden ${
              mediaPlayback.isPlaying || activePopup === 'music'
                ? 'theme-accent-soft font-bold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span className="relative inline-flex items-center justify-center h-[19px]">
              {mediaPlayback.isPlaying ? (
                <span className="audio-eq-bars" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
              ) : (
                <Headphones className="w-[19px] h-[19px]" />
              )}
            </span>
            <span className="text-[11px] leading-none whitespace-nowrap">
              {isEn ? 'Player' : 'נגן'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => togglePopup('mobile_more')}
            aria-expanded={mobileMoreOpen}
            aria-label={isEn ? 'More tools and settings' : 'עוד כלים והגדרות'}
            className={`min-h-[44px] min-w-[44px] py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors ${
              mobileMoreOpen || activeTab === 'you'
                ? 'theme-accent-soft font-bold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <MoreHorizontal className="w-[19px] h-[19px]" />
            <span className="text-[11px] leading-none whitespace-nowrap">
              {isEn ? 'More' : 'עוד'}
            </span>
          </button>
        </div>
      </nav>

      {/* Mobile "More" Bottom Sheet (Zero background blur) */}
      {mobileMoreOpen && (
        <div
          dir={dir}
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'More tools & settings' : 'כלים נוספים והגדרות'}
          onClick={() => closePopup('mobile_more')}
          className="md:hidden fixed inset-0 z-50 bg-slate-950/35 flex items-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[85dvh] rounded-t-3xl bg-[var(--surface-elevated)] border-t border-[var(--border)] shadow-2xl flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)] text-[var(--text-primary)]"
          >
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between gap-2 shrink-0">
              <span className="font-display text-sm font-extrabold text-[var(--text-primary)]">
                {isEn ? 'Tools & Account' : 'כלים נוספים וחשבון'}
              </span>
              <button
                type="button"
                onClick={() => closePopup('mobile_more')}
                aria-label={isEn ? 'Close menu' : 'סגור תפריט עוד'}
                className="min-w-[44px] min-h-[44px] rounded-xl bg-[var(--surface-muted)] text-[var(--text-primary)] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 overflow-y-auto grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  closePopup('mobile_more');
                  onOpenProfile();
                }}
                className="min-h-[52px] px-3 py-2 rounded-2xl bg-[var(--surface-muted)] text-[var(--text-primary)] text-xs font-bold flex items-center gap-2.5 text-start"
              >
                {isEffectivelySignedIn && effectiveProfile ? (
                  <UserAvatar src={effectiveProfile.avatarUrl} name={effectiveProfile.displayName} size="xs" />
                ) : (
                  <UserIcon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                )}
                <span className="truncate">
                  {isEffectivelySignedIn && effectiveProfile
                    ? effectiveProfile.displayName
                    : isEn ? 'My Profile' : 'הפרופיל שלי'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  closePopup('mobile_more');
                  onOpenMobileChat();
                }}
                className="min-h-[52px] px-3 py-2 rounded-2xl bg-[var(--surface-muted)] text-[var(--text-primary)] text-xs font-bold flex items-center gap-2.5 text-start"
              >
                <MessageCircle className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>{isEn ? 'Live Chat' : 'צ׳אט חי'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleAmbientAudio}
                className={`min-h-[52px] px-3 py-2 rounded-2xl text-xs font-bold flex items-center gap-2.5 text-start ${
                  ambientAudioActive
                    ? 'theme-accent-btn'
                    : 'bg-[var(--surface-muted)] text-[var(--text-primary)]'
                }`}
              >
                {ambientAudioActive ? (
                  <Volume2 className="w-4 h-4 shrink-0" />
                ) : (
                  <Trees className="w-4 h-4 shrink-0 text-[var(--accent)]" />
                )}
                <span>
                  {ambientAudioActive
                    ? isEn ? 'Nature Audio: On' : 'צלילי טבע: פעיל'
                    : isEn ? 'Nature Audio' : 'צלילי רקע וטבע'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => openPopup('pet')}
                className="min-h-[52px] px-3 py-2 rounded-2xl bg-amber-500/15 text-amber-900 dark:text-amber-200 text-xs font-bold flex items-center gap-2.5 text-start"
              >
                <span aria-hidden="true" className="text-sm leading-none">
                  {COMPANION_PET_BY_ID[petId].emoji}
                </span>
                <span>{isEn ? 'Treat Pet' : 'פנק חיה · בחר ושחק'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                className="min-h-[52px] px-3 py-2 rounded-2xl bg-[var(--surface-muted)] text-[var(--text-primary)] text-xs font-bold flex items-center gap-2.5 text-start"
              >
                {theme === 'dark' ? (
                  <Moon className="w-4 h-4 text-[#e2b35b] shrink-0" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-600 shrink-0" />
                )}
                <span>
                  {theme === 'dark'
                    ? isEn ? 'Light Mode' : 'מצב יום (בהיר)'
                    : isEn ? 'Dark Mode' : 'מצב לילה (כהה)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  closePopup('mobile_more');
                  onOpenHubsDrawer();
                }}
                className="min-h-[52px] px-3 py-2 rounded-2xl bg-[var(--surface-muted)] text-[var(--text-primary)] text-xs font-bold flex items-center gap-2.5 text-start"
              >
                <Menu className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>{isEn ? 'All Hubs' : 'כל המתחמים'}</span>
              </button>

              <div className="col-span-2 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)] p-2.5 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[var(--text-primary)]">
                  <Globe className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  <span>מוקד ישראלים בעולם</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {globalHubs.map((hub) => {
                    const active = activeGlobalHub === hub.id;
                    return (
                      <button
                        key={hub.id}
                        type="button"
                        onClick={() => setActiveGlobalHub(hub.id)}
                        className={`h-7 px-2.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border)]'
                        }`}
                      >
                        {hub.labelHe}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="col-span-2 pt-1 flex items-center justify-center">
                <PWAInstallButton className="w-full min-h-[44px] rounded-xl text-xs font-bold justify-center" />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
