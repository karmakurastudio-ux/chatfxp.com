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
  X,
  Zap,
} from 'lucide-react';
import {
  PORTAL_INTERESTS,
  TRENDING_QUICK_TAGS,
  UNIFIED_SORT_MODES,
  type UnifiedFeedSortMode,
} from '../config/interestsAndTravel';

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
}

const SORT_ICONS: Record<UnifiedFeedSortMode, typeof Sparkles> = {
  best: Sparkles,
  hot: Flame,
  trending: TrendingUp,
  new: Clock,
  top: Trophy,
  rising: Zap,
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
}: FeedSortAndInterestsBarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [blockManagerOpen, setBlockManagerOpen] = useState(false);
  const [customBlockInput, setCustomBlockInput] = useState('');
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!dropdownOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [dropdownOpen]);

  const currentSort =
    UNIFIED_SORT_MODES.find((m) => m.id === sortMode) || UNIFIED_SORT_MODES[0];
  const CurrentSortIcon = SORT_ICONS[currentSort.id];
  const activeInterest = activeInterestId
    ? PORTAL_INTERESTS.find((i) => i.id === activeInterestId) || null
    : null;
  const isPoliticalBlocked = blockedTags.includes('פוליטיקה');

  return (
    <section
      dir="rtl"
      aria-label="מיון פיד, נושאים חמים וחסימת תגיות"
      className="mb-4 space-y-2.5"
    >
      {/* Row 1: Unified Reddit + 9GAG Sort Bar & Dropdown */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-[#e2e5dc] dark:border-[#1c352c] px-3 py-2 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {/* Reddit-style Sort Dropdown */}
          <div ref={menuRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setDropdownOpen((v) => !v)}
              aria-expanded={dropdownOpen}
              className="h-9 px-3 rounded-xl theme-accent-soft text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <CurrentSortIcon className="w-3.5 h-3.5 shrink-0" />
              <span>מיין לפי: {currentSort.shortHe}</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-75 shrink-0" />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 top-11 z-40 w-60 rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] shadow-xl p-1.5 space-y-0.5">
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
                      className={`w-full px-2.5 py-2 rounded-xl text-right flex items-start gap-2 transition-colors ${
                        selected
                          ? 'theme-accent-btn font-bold'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-[#eff3ee] dark:hover:bg-[#132922]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                      <div className="min-w-0">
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
          </div>

          <span aria-hidden="true" className="h-5 w-px bg-[#e2e5dc] dark:bg-[#1c352c] mx-0.5 shrink-0 hidden sm:inline" />

          {/* 9GAG + Reddit Instant Sort Tabs (md+) */}
          <div className="hidden sm:flex items-center gap-1">
            {UNIFIED_SORT_MODES.map((mode) => {
              const Icon = SORT_ICONS[mode.id];
              const active = mode.id === sortMode;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onChangeSortMode(mode.id)}
                  className={`h-8 px-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                    active
                      ? 'theme-accent-btn'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-[#eff3ee] dark:hover:bg-[#132922]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{mode.shortHe}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Interest Filter Indicator OR Block Tags Button */}
        <div className="flex items-center gap-1.5 shrink-0">
          {activeInterest && (
            <button
              type="button"
              onClick={onClearInterest}
              className="h-8 px-2.5 rounded-xl theme-gold-soft text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
              title="נקה סינון תחום עניין"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: activeInterest.accentHex }}
              />
              <span>תחום: {activeInterest.labelHe}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setBlockManagerOpen((v) => !v)}
            className={`h-8 px-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              blockedTags.length > 0
                ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-300/70 dark:border-amber-700/60'
                : 'text-slate-600 dark:text-slate-300 hover:bg-[#eff3ee] dark:hover:bg-[#132922]'
            }`}
          >
            <Ban className="w-3.5 h-3.5 shrink-0" />
            <span>
              חסום תגיות{blockedTags.length > 0 ? ` (${blockedTags.length})` : ''}
            </span>
          </button>
        </div>
      </div>

      {/* Row 2: Quick Trending Topic Tags Strip (Zero horizontal scrollbars) */}
      <div className="flex flex-wrap items-center gap-1.5">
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
              className={`portal-nav-tab h-8 px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 border ${
                isSelected
                  ? 'portal-nav-tab-active border-transparent font-bold'
                  : 'bg-white/90 dark:bg-[#0d1e19]/90 border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-200'
              }`}
            >
              <Hash className="w-3 h-3 opacity-65 shrink-0" />
              <span>{tag}</span>
            </button>
          );
        })}
      </div>

      {/* Row 3: 9GAG-Inspired "Want fewer political content? Block tags" Control Banner */}
      {!bannerDismissed && !isPoliticalBlocked && (
        <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300/70 dark:border-amber-700/50 border-r-4 border-r-[#c79236] px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="font-semibold text-slate-800 dark:text-amber-100">
              רוצה פחות תוכן פוליטי בפיד?
            </span>
            <button
              type="button"
              onClick={onToggleBlockPolitical}
              className="inline-flex items-center gap-1 font-bold text-[#0f5e43] dark:text-emerald-300 hover:underline whitespace-nowrap"
            >
              <Ban className="w-3.5 h-3.5 shrink-0" />
              <span>חסום תגיות פוליטיקה</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="הסתר הודעה"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:bg-amber-200/50 dark:hover:bg-amber-900/40 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Block Tags Manager Drawer */}
      {blockManagerOpen && (
        <div className="rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] p-3.5 space-y-3 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              סינון וחסימת תגיות אישית
            </div>
            <button
              type="button"
              onClick={() => setBlockManagerOpen(false)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white"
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
              className="h-9 px-3.5 rounded-xl theme-accent-btn text-xs font-bold whitespace-nowrap"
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
