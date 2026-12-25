import { useMemo, useState } from 'react';
import { Calendar, Check, Moon, RotateCcw, Sparkles, Sun, Wand2, X } from 'lucide-react';
import {
  AMBIANCE_THEMES,
  SKIN_CATEGORIES,
  type AmbianceThemeId,
  type DecorationsMode,
  type SkinCategoryId,
} from '../config/ambianceThemes';
import type { ActiveHolidayMatch } from '../config/holidayCalendar';
import { ChatFxpMark } from './PortalLogo';
import { MiniStringLightsPreview } from './TopBarStringLights';

interface SkinStudioModalProps {
  open: boolean;
  onClose: () => void;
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
  const [selectedCategory, setSelectedCategory] = useState<'all' | SkinCategoryId>('all');

  const visibleSkins = useMemo(() => {
    if (selectedCategory === 'all') return AMBIANCE_THEMES;
    return AMBIANCE_THEMES.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="סטודיו ערכות עיצוב ותלבושות"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-3xl rounded-t-3xl sm:rounded-3xl bg-[#f7faf6]/98 dark:bg-[#081914]/98 border border-[#cfe0d2] dark:border-emerald-400/20 shadow-[0_24px_70px_rgba(3,12,9,0.55)] flex flex-col max-h-[90dvh] overflow-hidden"
      >
        {/* Top Modal Header */}
        <div className="px-4 sm:px-6 pt-4 pb-3 border-b border-black/8 dark:border-white/10 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="w-7 h-7 rounded-xl theme-accent-btn inline-flex items-center justify-center shrink-0">
                <Wand2 className="w-4 h-4" />
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white tracking-tight">
                ערכות עיצוב ותלבושות לאתר
              </h2>
              {activeHoliday && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/18 text-amber-800 dark:text-amber-300 border border-amber-500/30 inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  <span>חג פעיל היום: {activeHoliday.eventLabelHe}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300/85 mt-1">
              כל ערכה משנה יחד את הרקע, זכוכית החלונות, צבעי הלוגו והתלבושת שעליו, ושרשרת נורות הבר העליון
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור סטודיו עיצוב"
            className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-black/6 dark:hover:bg-white/10 shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
          {/* Quick Controls Bar: Light/Dark + Liquid Glass + Auto-Holiday + Decorations */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {/* Theme Mode */}
            <div className="p-1 rounded-xl bg-black/5 dark:bg-white/6 border border-black/8 dark:border-white/10 grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => onSetTheme('light')}
                className={`h-9 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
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
                className={`h-9 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                  theme === 'dark'
                    ? 'bg-slate-900 text-white shadow-xs ring-1 ring-white/15'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>כהה</span>
              </button>
            </div>

            {/* Auto-Holiday Switch */}
            <button
              type="button"
              role="switch"
              aria-checked={autoHolidayEnabled}
              onClick={onToggleAutoHoliday}
              className="px-3 py-2 rounded-xl bg-black/4 dark:bg-white/5 border border-black/8 dark:border-white/10 flex items-center justify-between gap-2 text-right hover:bg-black/7 dark:hover:bg-white/8 transition-colors"
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                  התלבשות בחגים
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {autoHolidayEnabled ? 'אוטומטי בתאריכי חג' : 'ידני בלבד'}
                </div>
              </div>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                  autoHolidayEnabled
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-300/60 text-slate-600 dark:bg-slate-700/70 dark:text-slate-400'
                }`}
              >
                {autoHolidayEnabled ? 'פועל' : 'כבוי'}
              </span>
            </button>

            {/* Decorations Intensity Switch */}
            <button
              type="button"
              role="switch"
              aria-checked={decorationsMode === 'festive'}
              onClick={onToggleDecorationsMode}
              className="px-3 py-2 rounded-xl bg-black/4 dark:bg-white/5 border border-black/8 dark:border-white/10 flex items-center justify-between gap-2 text-right hover:bg-black/7 dark:hover:bg-white/8 transition-colors"
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                  תלבושת ונורות
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {decorationsMode === 'festive' ? 'כובע לוגו + כבל לד' : 'רקע וזכוכית בלבד'}
                </div>
              </div>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                  decorationsMode === 'festive'
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-300/60 text-slate-600 dark:bg-slate-700/70 dark:text-slate-400'
                }`}
              >
                {decorationsMode === 'festive' ? 'חגיגי' : 'רגוע'}
              </span>
            </button>

            {/* Liquid Milk Glass Switch */}
            <button
              type="button"
              role="switch"
              aria-checked={milkGlassEnabled}
              onClick={onToggleMilkGlass}
              className="px-3 py-2 rounded-xl bg-black/4 dark:bg-white/5 border border-black/8 dark:border-white/10 flex items-center justify-between gap-2 text-right hover:bg-black/7 dark:hover:bg-white/8 transition-colors"
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                  זכוכית נוזלית
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {milkGlassEnabled ? 'שקיפות מותאמת' : 'כרטיסים אטומים'}
                </div>
              </div>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                  milkGlassEnabled
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-300/60 text-slate-600 dark:bg-slate-700/70 dark:text-slate-400'
                }`}
              >
                {milkGlassEnabled ? 'פועל' : 'כבוי'}
              </span>
            </button>
          </div>

          {/* Category Tabs + Reset Button */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {SKIN_CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`h-8 px-3 rounded-xl text-xs font-bold transition-all ${
                      isSelected
                        ? 'theme-accent-btn shadow-xs'
                        : 'bg-black/5 dark:bg-white/6 text-slate-700 dark:text-slate-200 hover:bg-black/10 dark:hover:bg-white/12'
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
                className="h-8 px-2.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 bg-black/5 dark:bg-white/6 text-slate-700 dark:text-slate-200 hover:bg-black/10 dark:hover:bg-white/12 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {autoHolidayEnabled && activeHoliday
                    ? `חזור לאוטומטי (${activeHoliday.eventLabelHe})`
                    : 'איפוס לחופת הג׳ונגל'}
                </span>
              </button>
            )}
          </div>

          {/* 11-Skin Visual Gallery Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {visibleSkins.map((item) => {
              const selected = activeSkinId === item.id;
              const isTodayHoliday = activeHoliday?.skinId === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSkin(item.id)}
                  className={`group relative rounded-2xl overflow-hidden text-right border transition-all duration-200 flex flex-col ${
                    selected
                      ? 'border-[var(--theme-accent)] ring-2 ring-[var(--theme-accent)]/35 shadow-lg scale-[1.005]'
                      : 'border-black/10 dark:border-white/12 hover:border-[var(--theme-accent)]/55 hover:shadow-md'
                  }`}
                >
                  {/* Visual Wallpaper + Draped Mini LED Cable + Monogram Logo Preview Header */}
                  <div className="relative h-24 w-full overflow-hidden bg-slate-900">
                    <img
                      src={item.backdropImageUrl}
                      alt={item.labelHe}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {/* Subtle gradient scrim for crisp miniature chrome readability */}
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(6,14,18,0.46) 0%, rgba(6,14,18,0.18) 48%, rgba(6,14,18,0.72) 100%)',
                      }}
                    />

                    {/* Miniature draped LED string light cable along top edge */}
                    {decorationsMode === 'festive' && (
                      <div className="absolute inset-x-0 top-0.5 px-1">
                        <MiniStringLightsPreview skin={item} />
                      </div>
                    )}

                    {/* Top corner status badges */}
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      {isTodayHoliday && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-400/95 text-slate-950 shadow-xs">
                          {isAutoHolidayApplied && selected ? 'חג פעיל אוטומטית' : 'חג היום'}
                        </span>
                      )}
                      {selected && (
                        <span className="w-6 h-6 rounded-full theme-accent-btn inline-flex items-center justify-center shadow-sm">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>

                    {/* Miniature Monogram Logo + Liquid Glass Sample Box */}
                    <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ChatFxpMark
                          skin={item}
                          showCostume={decorationsMode === 'festive'}
                          className="w-9 h-9 drop-shadow-md"
                        />
                        <div className="text-right">
                          <div className="text-xs font-extrabold text-white drop-shadow-xs leading-tight">
                            {item.labelHe}
                          </div>
                          <div className="text-[10px] text-white/85 drop-shadow-xs leading-tight">
                            {item.audienceHe}
                          </div>
                        </div>
                      </div>

                      {/* Mini Liquid Glass Box preview swatch */}
                      <div
                        className="px-2 py-1 rounded-lg backdrop-blur-md border text-[10px] font-bold text-white/95 shrink-0 flex items-center gap-1.5 shadow-xs"
                        style={{
                          background: `linear-gradient(135deg, ${item.swatchPrimary}99, ${item.swatchSecondary}77)`,
                          borderColor: `${item.logo.ringColor}88`,
                        }}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: item.logo.ringColor }}
                        />
                        <span>זכוכית</span>
                      </div>
                    </div>
                  </div>

                  {/* Description & Costume Details Footer */}
                  <div className="px-3 py-2.5 bg-white/95 dark:bg-[#0d221b]/95 flex-1 flex flex-col justify-between gap-1.5">
                    <p className="text-[11px] text-slate-700 dark:text-slate-200/90 leading-snug line-clamp-2">
                      {item.subtitleHe}
                    </p>
                    <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400 pt-1 border-t border-black/6 dark:border-white/8">
                      <span className="truncate inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3 shrink-0" style={{ color: item.swatchPrimary }} />
                        <span className="truncate">{item.logo.costumeLabelHe}</span>
                      </span>
                      <span className="shrink-0 font-semibold text-slate-600 dark:text-slate-300">
                        {item.stringLights.style === 'neon'
                          ? 'פס ניאון'
                          : item.stringLights.style === 'bunting' || item.stringLights.style === 'pennants'
                            ? 'דגלונים + לד'
                            : 'שרשרת לד'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {mediaPlaying && onStopMedia && (
            <div className="pt-2 border-t border-black/8 dark:border-white/10 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-600 dark:text-slate-300 truncate">
                מתנגן ברקע: {mediaTitleHe}
              </span>
              <button
                type="button"
                onClick={() => {
                  onStopMedia();
                  onClose();
                }}
                className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 font-medium whitespace-nowrap"
              >
                עצור שמע
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
