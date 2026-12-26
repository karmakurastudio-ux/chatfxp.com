import { useMemo, useState } from 'react';
import { Calendar, Check, Moon, Palette, RotateCcw, Sun, X } from 'lucide-react';
import {
  AMBIANCE_THEMES,
  SKIN_CATEGORIES,
  type AmbianceThemeId,
  type DecorationsMode,
  type SkinCategoryId,
} from '../config/ambianceThemes';
import type { ActiveHolidayMatch } from '../config/holidayCalendar';
import { ChatFxpMark } from './PortalLogo';
import { AnchoredBottomPopover } from './AnchoredBottomPopover';

interface SkinStudioModalProps {
  open: boolean;
  onClose: () => void;
  anchorEl?: HTMLElement | null;
  activeSkinId: AmbianceThemeId;
  manualSkinId: AmbianceThemeId | null;
  activeHoliday: ActiveHolidayMatch | null;
  isAutoHolidayApplied: boolean;
  autoHolidayEnabled: boolean;
  decorationsMode: DecorationsMode;
  theme: 'light' | 'dark';
  milkGlassEnabled: boolean;
  mediaPlaying?: boolean;
  mediaTitleHe?: string;
  onSelectSkin: (id: AmbianceThemeId) => void;
  onResetToAutoOrDefault: () => void;
  onToggleAutoHoliday: () => void;
  onToggleDecorationsMode: () => void;
  onSetTheme: (theme: 'light' | 'dark') => void;
  onToggleMilkGlass: () => void;
  onStopMedia?: () => void;
}

export function SkinStudioModal({
  open,
  onClose,
  anchorEl = null,
  activeSkinId,
  manualSkinId,
  activeHoliday,
  isAutoHolidayApplied,
  autoHolidayEnabled,
  decorationsMode,
  theme,
  milkGlassEnabled,
  mediaPlaying,
  mediaTitleHe,
  onSelectSkin,
  onResetToAutoOrDefault,
  onToggleAutoHoliday,
  onToggleDecorationsMode,
  onSetTheme,
  onToggleMilkGlass,
  onStopMedia,
}: SkinStudioModalProps) {
  // Lead immediately with the bright, curated Art & Daylight pack instead of dark holiday clutter
  const [selectedCategory, setSelectedCategory] = useState<'all' | SkinCategoryId>('art');

  const visibleSkins = useMemo(() => {
    if (selectedCategory === 'all') return AMBIANCE_THEMES;
    return AMBIANCE_THEMES.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <AnchoredBottomPopover
      open={open}
      onClose={onClose}
      anchorEl={anchorEl}
      preferredWidth={620}
      ariaLabel="סטודיו ערכות עיצוב ותלבושות"
      className="rounded-2xl sm:rounded-3xl bg-white/[0.98] dark:bg-[#0b1815]/[0.98] backdrop-blur-xl border shadow-[0_24px_64px_rgba(15,23,42,0.22)] max-h-[min(78dvh,640px)] overflow-hidden"
    >
      {/* Clean Bright Header */}
      <div
        className="px-4 sm:px-5 pt-4 pb-3 border-b flex items-start justify-between gap-3 shrink-0"
        style={{ borderColor: 'var(--portal-border)' }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="w-8 h-8 rounded-xl theme-accent-btn inline-flex items-center justify-center shrink-0">
              <Palette className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-[17px] font-extrabold text-slate-950 dark:text-white tracking-tight">
                ערכות עיצוב ואמנות לאתר
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                כל ערכה מחליפה את פלטת הצבעים המלאה, הכפתורים, הכרטיסים והרקע — בקריאות חדה ובהירה
              </p>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="סגור סטודיו עיצוב"
          className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-black/6 dark:hover:bg-white/10 shrink-0 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
        {/* Compact Mode & Style Controls */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {/* Light / Dark Mode Switch */}
          <div className="p-1 rounded-xl bg-slate-100 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => onSetTheme('light')}
              className={`h-8 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 transition-all cursor-pointer ${
                theme === 'light'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>בהיר</span>
            </button>
            <button
              type="button"
              onClick={() => onSetTheme('dark')}
              className={`h-8 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 transition-all cursor-pointer ${
                theme === 'dark'
                  ? 'bg-slate-900 text-white shadow-xs ring-1 ring-white/15'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>כהה</span>
            </button>
          </div>

          {/* Liquid Milk Glass Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={milkGlassEnabled}
            onClick={onToggleMilkGlass}
            className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2 text-right hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <span className="text-[11.5px] font-bold text-slate-800 dark:text-white truncate">
              זכוכית בהירה
            </span>
            <span
              className="text-[10.5px] font-extrabold shrink-0"
              style={{ color: milkGlassEnabled ? 'var(--theme-accent-text)' : undefined }}
            >
              {milkGlassEnabled ? 'פועל' : 'אטום'}
            </span>
          </button>

          {/* Decorations Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={decorationsMode === 'festive'}
            onClick={onToggleDecorationsMode}
            className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2 text-right hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <span className="text-[11.5px] font-bold text-slate-800 dark:text-white truncate">
              עיטורי לוגו
            </span>
            <span
              className="text-[10.5px] font-extrabold shrink-0"
              style={{ color: decorationsMode === 'festive' ? 'var(--theme-accent-text)' : undefined }}
            >
              {decorationsMode === 'festive' ? 'פעיל' : 'נקי'}
            </span>
          </button>

          {/* Auto-Holiday Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={autoHolidayEnabled}
            onClick={onToggleAutoHoliday}
            className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2 text-right hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <span className="text-[11.5px] font-bold text-slate-800 dark:text-white truncate inline-flex items-center gap-1">
              <Calendar className="w-3 h-3 shrink-0 opacity-70" />
              <span>חגים אוט׳</span>
            </span>
            <span
              className="text-[10.5px] font-extrabold shrink-0"
              style={{ color: autoHolidayEnabled ? 'var(--theme-accent-text)' : undefined }}
            >
              {autoHolidayEnabled ? 'פועל' : 'כבוי'}
            </span>
          </button>
        </div>

        {/* Category Tabs + Reset */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {SKIN_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`h-8 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'theme-accent-btn shadow-xs'
                      : 'bg-slate-100 dark:bg-white/[0.07] text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-white/[0.12]'
                  }`}
                >
                  {cat.labelHe}
                </button>
              );
            })}
          </div>

          {manualSkinId && (
            <button
              type="button"
              onClick={onResetToAutoOrDefault}
              className="h-8 px-2.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 bg-slate-100 dark:bg-white/[0.07] text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-white/[0.12] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>איפוס לברירת מחדל</span>
            </button>
          )}
        </div>

        {/* Bright Artistic Skin Gallery Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {visibleSkins.map((item) => {
            const selected = activeSkinId === item.id;
            const isTodayHoliday = activeHoliday?.skinId === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSkin(item.id)}
                className={`group relative rounded-2xl overflow-hidden text-right border transition-all duration-200 flex flex-col cursor-pointer bg-white dark:bg-[#0f1f1a] ${
                  selected
                    ? 'ring-2 shadow-md'
                    : 'border-slate-200 dark:border-white/12 hover:shadow-md'
                }`}
                style={
                  selected
                    ? {
                        borderColor: item.swatchPrimary,
                        boxShadow: `0 0 0 2px ${item.swatchPrimary}33, 0 10px 24px -10px ${item.swatchPrimary}55`,
                      }
                    : undefined
                }
              >
                {/* Luminous Artwork Preview Header */}
                <div className="relative h-28 w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                  <img
                    src={item.backdropImageUrl}
                    alt={item.labelHe}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {/* Measured bottom gradient scrim only — keeps upper artwork bright & vibrant */}
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(15,23,42,0.06) 0%, rgba(15,23,42,0.16) 52%, rgba(15,23,42,0.72) 100%)',
                    }}
                  />

                  {/* Top Left Selection Indicator */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    {isTodayHoliday && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-400 text-slate-950 shadow-xs">
                        {isAutoHolidayApplied && selected ? 'חג פעיל' : 'חג היום'}
                      </span>
                    )}
                    {selected && (
                      <span
                        className="w-6 h-6 rounded-full text-white inline-flex items-center justify-center shadow-sm"
                        style={{ backgroundColor: item.swatchPrimary }}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>

                  {/* Bottom Artwork Overlay: Logo + Name */}
                  <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <ChatFxpMark
                        skin={item}
                        showCostume={decorationsMode === 'festive'}
                        className="w-9 h-9 drop-shadow-md shrink-0"
                      />
                      <div className="text-right min-w-0">
                        <div className="text-[13px] font-extrabold text-white drop-shadow-xs leading-tight truncate">
                          {item.labelHe}
                        </div>
                        <div className="text-[10.5px] text-white/90 drop-shadow-xs leading-tight truncate">
                          {item.audienceHe}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bright Readable Footer with Live 3-Color UI Palette Swatches */}
                <div className="px-3.5 py-2.5 bg-white dark:bg-[#0e1e19] flex-1 flex flex-col justify-between gap-2">
                  <p className="text-[11.5px] text-slate-700 dark:text-slate-200 leading-snug line-clamp-2">
                    {item.subtitleHe}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 dark:border-white/8 text-[10.5px]">
                    <span className="text-slate-500 dark:text-slate-400 truncate">
                      {item.logo.costumeLabelHe}
                    </span>
                    <span className="inline-flex items-center gap-1 shrink-0" aria-label="פלטת צבעי הערכה">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: item.swatchPrimary }}
                      />
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: item.swatchSecondary }}
                      />
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: item.logo.ringColor }}
                      />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {mediaPlaying && onStopMedia && (
          <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-600 dark:text-slate-300 truncate">
              מתנגן ברקע: {mediaTitleHe}
            </span>
            <button
              type="button"
              onClick={() => {
                onStopMedia();
                onClose();
              }}
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 font-bold whitespace-nowrap cursor-pointer"
            >
              עצור שמע
            </button>
          </div>
        )}
      </div>
    </AnchoredBottomPopover>
  );
}
