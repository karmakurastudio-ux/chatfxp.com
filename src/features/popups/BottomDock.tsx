import {
  Calendar,
  CloudSun,
  Flame,
  Headphones,
  Palette,
  Pause,
  Play,
  TrendingUp,
} from 'lucide-react';
import { ContextRssAutoFlipBar } from '../../components/LivePulseAndRssBar';
import { PWAInstallButton } from '../../components/PWAInstallButton';
import { useLocale } from '../../core/locale/LocaleContext';
import { useUIStore } from '../../core/store/useUIStore';
import { AmbientSoundTrigger, type AmbientNatureController } from '../audio/AmbientSoundControl';
import { COMPANION_PET_BY_ID, type CompanionPetId } from '../../utils/petCompanion';
import type { AmbianceThemeSpec } from '../../config/ambianceThemes';
import type { IsraelPulseData, SubsiteId } from '../../types/portal';
import type { DockTriggerRefs } from './dockRefs';

export interface BottomDockProps {
  activeSubsite: SubsiteId;
  pulseHotEvents: IsraelPulseData['events'];
  isPageScrolled: boolean;
  milkGlassEnabled: boolean;
  mediaPlayback: { isPlaying: boolean; titleHe: string };
  ambientNature: AmbientNatureController;
  petId: CompanionPetId;
  crittersVisible: boolean;
  activeAmbiance: AmbianceThemeSpec;
  dockRefs: DockTriggerRefs;
  onStartTopicFromHeadline: (headline: string, url: string) => void;
  onToggleMusicPlay: () => void;
}

/**
 * Single canonical Desktop Bottom Dock.
 * - Fixed ticker bug: clicking "All News & Markets" opens 'news' (not 'stocks').
 * - Uses useUIStore so only one bottom-dock popup can be open at a time.
 * - Uses semantic CSS variables and logical layout classes.
 */
export function BottomDock({
  activeSubsite,
  pulseHotEvents,
  isPageScrolled,
  milkGlassEnabled,
  mediaPlayback,
  ambientNature,
  petId,
  crittersVisible,
  activeAmbiance,
  dockRefs,
  onStartTopicFromHeadline,
  onToggleMusicPlay,
}: BottomDockProps) {
  const { region, dir } = useLocale();
  const isEn = region.language === 'en';
  const { activePopup, togglePopup, openPopup, closeAllPopups } = useUIStore();

  const activePillStyle = {
    backgroundColor: 'var(--accent-soft)',
    color: 'var(--theme-accent-text)',
    borderColor: 'color-mix(in srgb, var(--accent) 40%, transparent)',
  };

  return (
    <nav
      dir={dir}
      data-bottom-dock="desktop"
      data-viewport-widget="single-news-ticker"
      aria-label={isEn ? 'Live ticker and quick tools' : 'סרגל מבזקים וכלים מהירים'}
      className={`hidden md:block fixed bottom-0 inset-x-0 z-30 h-[60px] lg:h-[64px] ${
        milkGlassEnabled
          ? 'milk-glass-bar border-t'
          : 'bg-[var(--surface)] border-t border-[var(--border)]'
      } shadow-[0_-8px_28px_rgba(7,19,16,0.12)] overflow-visible`}
    >
      <div className="h-full max-w-[1920px] mx-auto px-4 lg:px-6 flex items-center justify-between gap-3.5 overflow-visible">
        {/* Start: Generous Live News & Markets Ticker */}
        <div className="flex-1 min-w-0 flex items-center overflow-hidden">
          <ContextRssAutoFlipBar
            activeSubsite={activeSubsite}
            hotEvents={pulseHotEvents}
            compactOnScroll={isPageScrolled}
            inlineBottom
            onStartTopicFromHeadline={onStartTopicFromHeadline}
            onOpenNewsHub={() => togglePopup('news', dockRefs.news.current)}
            onOpenInfoPopup={(kind, triggerEl) => togglePopup(kind, triggerEl)}
          />
        </div>

        <span aria-hidden="true" className="h-7 w-px bg-[var(--border)] shrink-0" />

        {/* End: Full Direct Visible Controls */}
        <div className="flex items-center gap-1 lg:gap-1.5 shrink-0">
          <button
            ref={dockRefs.stocks}
            type="button"
            data-dock-popover-trigger="stocks"
            onClick={(e) => togglePopup('stocks', e.currentTarget)}
            aria-expanded={activePopup === 'stocks'}
            title={isEn ? 'Stocks & Crypto' : 'מניות וקריפטו'}
            style={activePopup === 'stocks' ? activePillStyle : undefined}
            className={`h-9 px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              activePopup === 'stocks'
                ? ''
                : 'border-transparent bg-[var(--surface-muted)] text-[var(--text-primary)] hover:opacity-85'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" />
            <span className="hidden xl:inline">{isEn ? 'Stocks' : 'מניות'}</span>
          </button>

          <button
            ref={dockRefs.news}
            type="button"
            data-dock-popover-trigger="news"
            onClick={(e) => togglePopup('news', e.currentTarget)}
            aria-expanded={activePopup === 'news'}
            title={isEn ? 'News & Headlines' : 'חדשות ומבזקים'}
            style={activePopup === 'news' ? activePillStyle : undefined}
            className={`h-9 px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              activePopup === 'news'
                ? ''
                : 'border-transparent bg-[var(--surface-muted)] text-[var(--text-primary)] hover:opacity-85'
            }`}
          >
            <Flame className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" />
            <span className="hidden xl:inline">{isEn ? 'News' : 'חדשות'}</span>
          </button>

          <button
            ref={dockRefs.weather}
            type="button"
            data-dock-popover-trigger="weather"
            onClick={(e) => togglePopup('weather', e.currentTarget)}
            aria-expanded={activePopup === 'weather'}
            title={isEn ? 'Weather Forecast' : 'תחזית מזג אוויר'}
            style={activePopup === 'weather' ? activePillStyle : undefined}
            className={`h-9 px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              activePopup === 'weather'
                ? ''
                : 'border-transparent bg-[var(--surface-muted)] text-[var(--text-primary)] hover:opacity-85'
            }`}
          >
            <CloudSun className="w-3.5 h-3.5 shrink-0 text-amber-500" />
            <span className="hidden xl:inline">{isEn ? 'Weather' : 'תחזית'}</span>
          </button>

          <button
            ref={dockRefs.calendar}
            type="button"
            data-dock-popover-trigger="calendar"
            onClick={(e) => togglePopup('calendar', e.currentTarget)}
            aria-expanded={activePopup === 'calendar'}
            title={isEn ? 'Calendar & Holidays' : 'לוח שנה וחגים'}
            style={activePopup === 'calendar' ? activePillStyle : undefined}
            className={`h-9 px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              activePopup === 'calendar'
                ? ''
                : 'border-transparent bg-[var(--surface-muted)] text-[var(--text-primary)] hover:opacity-85'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" />
            <span className="hidden 2xl:inline">{isEn ? 'Calendar' : 'לוח שנה'}</span>
          </button>

          <span aria-hidden="true" className="h-6 w-px bg-[var(--border)] mx-0.5 shrink-0" />

          {/* Single DJ Music Player Play/Pause */}
          <button
            type="button"
            data-bird-perch="music"
            onClick={onToggleMusicPlay}
            aria-label={
              mediaPlayback.isPlaying
                ? isEn ? 'Pause music' : 'השהה נגן מוזיקה'
                : isEn ? 'Play music' : 'הפעל נגן מוזיקה'
            }
            title={
              mediaPlayback.isPlaying
                ? mediaPlayback.titleHe
                  ? `${isEn ? 'Now playing' : 'מנגן עכשיו'}: ${mediaPlayback.titleHe}`
                  : isEn ? 'Pause music' : 'השהה מוזיקה'
                : isEn ? 'Play music' : 'הפעל מוזיקה'
            }
            style={
              mediaPlayback.isPlaying
                ? undefined
                : { backgroundColor: 'var(--accent-soft)', color: 'var(--theme-accent-text)' }
            }
            className={`h-9 w-9 rounded-xl inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
              mediaPlayback.isPlaying ? 'theme-accent-btn shadow-sm' : 'hover:opacity-90'
            }`}
          >
            {mediaPlayback.isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
          </button>

          {/* Single DJ Music Player Queue / Megamix Popover Trigger */}
          <button
            ref={dockRefs.music}
            type="button"
            data-dock-popover-trigger="music"
            onClick={(e) => togglePopup('music', e.currentTarget)}
            aria-expanded={activePopup === 'music'}
            aria-pressed={activePopup === 'music'}
            title={
              mediaPlayback.isPlaying && mediaPlayback.titleHe
                ? `${isEn ? 'Playing' : 'מתנגן'}: ${mediaPlayback.titleHe}`
                : isEn ? 'Open Music & Radio Player' : 'פתח נגן מוזיקה, מגה-מיקס 107.5 FM ורדיו'
            }
            style={activePopup === 'music' || mediaPlayback.isPlaying ? activePillStyle : undefined}
            className={`h-9 px-2.5 lg:px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              activePopup === 'music' || mediaPlayback.isPlaying
                ? ''
                : 'border-transparent bg-[var(--surface-muted)] text-[var(--text-primary)] hover:opacity-85'
            }`}
          >
            <Headphones className="w-4 h-4 shrink-0" />
            <span className="max-w-[96px] truncate hidden lg:inline">
              {mediaPlayback.isPlaying && mediaPlayback.titleHe
                ? mediaPlayback.titleHe
                : isEn ? 'Music' : 'מוזיקה'}
            </span>
          </button>

          {/* Unified Ambient Nature Audio Control */}
          <AmbientSoundTrigger ref={dockRefs.sounds} ambient={ambientNature} />

          {/* Single Companion Pet Play Trigger */}
          <button
            ref={dockRefs.pet}
            type="button"
            data-dock-popover-trigger="pet"
            onClick={(e) => togglePopup('pet', e.currentTarget)}
            aria-expanded={activePopup === 'pet'}
            className={`h-9 px-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activePopup === 'pet'
                ? 'bg-amber-500/22 text-amber-900 dark:text-amber-200 border border-amber-500/40'
                : 'bg-[var(--surface-muted)] text-amber-800 dark:text-[#f2c464] hover:bg-amber-500/15'
            }`}
            title={isEn ? 'Treat your companion pet' : 'החבר הקטן שלי — החלף חיה או זרוק פינוק'}
          >
            <span aria-hidden="true" className="text-base leading-none">
              {crittersVisible ? COMPANION_PET_BY_ID[petId].emoji : '🥭'}
            </span>
            <span className="hidden xl:inline">{isEn ? 'Treat Pet' : 'פנק חיה'}</span>
          </button>

          {/* Skins & Themes Studio Trigger */}
          <button
            ref={dockRefs.themes}
            type="button"
            data-dock-popover-trigger="themes"
            onClick={(e) => togglePopup('themes', e.currentTarget)}
            aria-expanded={activePopup === 'themes'}
            title={`${isEn ? 'Themes' : 'ערכות עיצוב ותלבושות'} — ${activeAmbiance.labelHe}`}
            style={activePopup === 'themes' ? activePillStyle : undefined}
            className={`h-9 px-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              activePopup === 'themes'
                ? ''
                : 'border-transparent bg-[var(--surface-muted)] text-[var(--text-primary)] hover:opacity-85'
            }`}
          >
            <Palette className="w-4 h-4 shrink-0 text-[var(--accent)]" />
            <span className="hidden 2xl:inline">{isEn ? 'Themes' : 'ערכות עיצוב'}</span>
          </button>

          {/* Install App Button */}
          <PWAInstallButton
            iconOnly
            dockTriggerId="install"
            guideOpen={activePopup === 'install'}
            onGuideOpenChange={(open) =>
              open ? openPopup('install') : closeAllPopups()
            }
            onBeforeTrigger={closeAllPopups}
          />
        </div>
      </div>
    </nav>
  );
}
