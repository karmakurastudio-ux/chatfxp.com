import { useEffect, useRef, useState } from 'react';
import {
  Ban,
  ChevronDown,
  Clock,
  Flame,
  Hash,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  PORTAL_INTERESTS,
  TRENDING_QUICK_TAGS,
  UNIFIED_SORT_MODES,
  type UnifiedFeedSortMode,
} from '../config/interestsAndTravel';

export type FeedTagContext = 'discovery' | 'reader' | 'forums' | 'groups' | 'search';

interface FeedSortAndInterestsBarProps {
  sortMode: UnifiedFeedSortMode;
  onChangeSortMode: (mode: UnifiedFeedSortMode) => void;
  activeInterestId: string | null;
  onClearInterest: () => void;
  activeTagQuery: string;
  onSelectQuickTag: (tag: string) => void;
  blockedTags: string[];
  onToggleBlockPolitical: () => void;
  onAddBlockedTag: (tag: string) => void;
  onRemoveBlockedTag: (tag: string) => void;
  tagContext?: FeedTagContext;
}

const SORT_ICONS: Record<UnifiedFeedSortMode, typeof Sparkles> = {
  best: Sparkles,
  hot: Flame,
  trending: TrendingUp,
  new: Clock,
  top: Trophy,
  rising: Zap,
  friends: Users,
};

export function FeedSortAndInterestsBar({
  sortMode,
  onChangeSortMode,
  activeInterestId,
  onClearInterest,
  activeTagQuery,
  onSelectQuickTag,
  blockedTags,
  onToggleBlockPolitical,
  onAddBlockedTag,
  onRemoveBlockedTag,
  tagContext = 'discovery',
}: FeedSortAndInterestsBarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [blockManagerOpen, setBlockManagerOpen] = useState(false);
  const [customBlockInput, setCustomBlockInput] = useState('');
  const containerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!dropdownOpen && !blockManagerOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
        setBlockManagerOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [dropdownOpen, blockManagerOpen]);

  const currentSort =
    UNIFIED_SORT_MODES.find((m) => m.id === sortMode) || UNIFIED_SORT_MODES[0];
  const CurrentSortIcon = SORT_ICONS[currentSort.id];
  const activeInterest = activeInterestId
    ? PORTAL_INTERESTS.find((i) => i.id === activeInterestId) || null
    : null;
  const isPoliticalBlocked = blockedTags.includes('פוליטיקה');

  return (
    <section
      ref={containerRef}
      dir="rtl"
      aria-label="מיון פיד, נושאים חמים וחסימת תגיות"
      className="relative mb-2.5"
    >
      {/* Single Compact Horizontal Scrollable Strip with subtle fade masks — never wraps into multiple rows */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-4 z-10 bg-gradient-to-l from-[#f6f4ee] dark:from-[#071310] to-transparent opacity-85"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-6 z-10 bg-gradient-to-r from-[#f6f4ee] dark:from-[#071310] to-transparent"
        />
        <div className="flex flex-nowrap items-center overflow-x-auto no-scrollbar whitespace-nowrap gap-1.5 sm:gap-2 py-1.5 px-1 scroll-fade-x">
          {/* Sort Dropdown Trigger */}
          <button
            type="button"
            onClick={() => {
              setBlockManagerOpen(false);
              setDropdownOpen((v) => !v);
            }}
            aria-expanded={dropdownOpen}
            className="min-h-[44px] sm:min-h-[36px] px-3 rounded-xl bg-white/95 dark:bg-[#0d1e19]/95 backdrop-blur-md border border-[#d6ddd3] dark:border-[#1c352c] shadow-2xs text-xs font-bold text-[#0b4f38] dark:text-emerald-300 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <CurrentSortIcon className="w-3.5 h-3.5 shrink-0" />
            <span>מיין לפי: {currentSort.shortHe}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 opacity-75 shrink-0 transition-transform ${
                dropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {/* Mute / Block Tags Trigger */}
          <button
            type="button"
            onClick={() => {
              setDropdownOpen(false);
              setBlockManagerOpen((v) => !v);
            }}
            aria-expanded={blockManagerOpen}
            className={`min-h-[44px] sm:min-h-[36px] px-3 rounded-xl backdrop-blur-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-colors ${
              blockedTags.length > 0
                ? 'bg-amber-50/95 dark:bg-amber-950/75 text-amber-900 dark:text-amber-200 border-amber-300/80 dark:border-amber-700/60'
                : 'bg-white/95 dark:bg-[#0d1e19]/95 border-[#d6ddd3] dark:border-[#1c352c] text-slate-800 dark:text-slate-100 hover:border-[#0f5e43]/40'
            }`}
          >
            <Ban className="w-3.5 h-3.5 shrink-0" />
            <span>
              חסום תגיות{blockedTags.length > 0 ? ` (${blockedTags.length})` : ''}
            </span>
          </button>

          {/* Active Interest Chip */}
          {activeInterest && (
            <button
              type="button"
              onClick={onClearInterest}
              className="min-h-[44px] sm:min-h-[36px] px-3 rounded-xl theme-gold-soft text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="נקה סינון תחום עניין"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: activeInterest.accentHex }}
              />
              <span>תחום: {activeInterest.labelHe}</span>
              <X className="w-3.5 h-3.5 shrink-0" />
            </button>
          )}

          {/* Active Search / Tag Filter Chip (1-click clearable & synced with Global Search) */}
          {activeTagQuery.trim() && (
            <button
              type="button"
              onClick={() => onSelectQuickTag('')}
              className="min-h-[44px] sm:min-h-[36px] px-3 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs"
              title="נקה חיפוש פעיל"
            >
              <Hash className="w-3.5 h-3.5 shrink-0" />
              <span>סינון: {activeTagQuery.trim()}</span>
              <X className="w-3.5 h-3.5 shrink-0" />
            </button>
          )}

          {/* Broad multi-topic hashtag strip ONLY in Discovery / Search / Forums / Groups — NEVER in Reader views */}
          {tagContext !== 'reader' && (
            <>
              <span
                aria-hidden="true"
                className="h-5 w-px bg-slate-300/70 dark:bg-emerald-800/70 shrink-0"
              />

              {/* Inline Scrollable Hashtag Pills */}
              {TRENDING_QUICK_TAGS.map((tag) => {
                const isSelected = activeTagQuery.trim().toLowerCase() === tag.toLowerCase();
                const isBlocked = blockedTags.some(
                  (b) => b.toLowerCase() === tag.toLowerCase(),
                );
                if (isBlocked) return null;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onSelectQuickTag(isSelected ? '' : tag)}
                    className={`min-h-[44px] sm:min-h-[36px] px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 border backdrop-blur-md transition-colors ${
                      isSelected
                        ? 'theme-accent-btn border-transparent font-bold shadow-xs'
                        : 'bg-white/92 dark:bg-[#0d1e19]/92 border-[#d6ddd3] dark:border-[#1c352c] text-slate-800 dark:text-slate-100 hover:border-[#0f5e43]/50'
                    }`}
                  >
                    <Hash className="w-3 h-3 opacity-70 shrink-0" />
                    <span>{tag}</span>
                  </button>
                );
              })}
            </>
          )}
        </div>
      </div>

      {/* Sort Dropdown Popover (Rendered Outside overflow-x-auto so it is never clipped) */}
      {dropdownOpen && (
        <div className="absolute right-0 top-[52px] z-40 w-64 max-w-[calc(100vw-24px)] rounded-2xl bg-white/98 dark:bg-[#0d1e19]/98 backdrop-blur-xl border border-[#e2e5dc] dark:border-[#1c352c] shadow-2xl p-1.5 space-y-0.5">
          <div className="px-2.5 py-1 text-[11px] font-bold text-slate-400 dark:text-slate-500">
            מיין פיד לפי
          </div>
          {UNIFIED_SORT_MODES.map((mode) => {
            const Icon = SORT_ICONS[mode.id];
            const selected = mode.id === sortMode;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  onChangeSortMode(mode.id);
                  setDropdownOpen(false);
                }}
                className={`w-full px-2.5 py-2 rounded-xl text-right flex items-start gap-2.5 transition-colors ${
                  selected
                    ? 'theme-accent-btn font-bold'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-[#eff3ee] dark:hover:bg-[#132922]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs leading-tight">{mode.labelHe}</div>
                  <div
                    className={`text-[10px] leading-tight mt-0.5 ${
                      selected ? 'opacity-85' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {mode.descHe}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Block / Mute Tags Manager Popover */}
      {blockManagerOpen && (
        <div className="mt-1 rounded-2xl bg-white/98 dark:bg-[#0d1e19]/98 backdrop-blur-xl border border-[#e2e5dc] dark:border-[#1c352c] p-3.5 space-y-3 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              סינון וחסימת תגיות אישית
            </div>
            <button
              type="button"
              onClick={() => setBlockManagerOpen(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white"
            >
              סגור
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = customBlockInput.trim();
              if (!clean) return;
              onAddBlockedTag(clean);
              setCustomBlockInput('');
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={customBlockInput}
              onChange={(e) => setCustomBlockInput(e.target.value)}
              placeholder="הקלד תגית או מילה לחסימה (למשל: פוליטיקה, ספוילר)..."
              className="flex-1 h-9 px-3 rounded-xl bg-[#f8f7f2] dark:bg-[#071310] border border-[#e2e5dc] dark:border-[#1c352c] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0f5e43]"
            />
            <button
              type="submit"
              className="h-9 px-3.5 rounded-xl theme-accent-btn text-xs font-bold whitespace-nowrap shrink-0"
            >
              חסום
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleBlockPolitical}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border transition-colors ${
                isPoliticalBlocked
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300'
                  : 'border-[#e2e5dc] dark:border-[#1c352c] text-slate-600 dark:text-slate-300'
              }`}
            >
              <Ban className="w-3 h-3" />
              <span>{isPoliticalBlocked ? 'פוליטיקה חסומה ✓' : 'חסום פוליטיקה'}</span>
            </button>

            {blockedTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onRemoveBlockedTag(tag)}
                className="h-7 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-medium inline-flex items-center gap-1 hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-colors"
                title="לחץ להסרת החסימה"
              >
                <span>{tag}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
