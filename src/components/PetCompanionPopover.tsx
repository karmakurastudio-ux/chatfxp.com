import { useState } from 'react';
import { VolumeX, Eye, Sparkles, X } from 'lucide-react';
import {
  COMPANION_PET_BY_ID,
  COMPANION_PET_SPECS,
  type CompanionPetId,
} from '../utils/petCompanion';
import { AnchoredBottomPopover } from './AnchoredBottomPopover';

interface PetCompanionPopoverProps {
  open: boolean;
  onClose: () => void;
  anchorEl?: HTMLElement | null;
  petId: CompanionPetId;
  onSelectPet: (petId: CompanionPetId) => void;
  petVisible: boolean;
  onTogglePetVisible: () => void;
  onThrowTreat: (treat: 'mango' | 'toy') => void;
  comboCount: number;
  className?: string;
}

/**
 * Compact frosted sage/emerald popover opened from `פנק חיה`.
 * Rendered in a top-layer portal anchored directly above its trigger button,
 * with no background blur or dimming so users keep interacting with the live feed.
 */
export function PetCompanionPopover({
  open,
  onClose,
  anchorEl = null,
  petId,
  onSelectPet,
  petVisible,
  onTogglePetVisible,
  onThrowTreat,
  comboCount,
  className = '',
}: PetCompanionPopoverProps) {
  const [recentThrow, setRecentThrow] = useState<'mango' | 'toy' | null>(null);

  const activePet = COMPANION_PET_BY_ID[petId];

  const handleThrow = (treat: 'mango' | 'toy') => {
    if (!petVisible) onTogglePetVisible();
    onThrowTreat(treat);
    setRecentThrow(treat);
    window.setTimeout(() => setRecentThrow(null), 500);
  };

  return (
    <AnchoredBottomPopover
      open={open}
      onClose={onClose}
      anchorEl={anchorEl}
      preferredWidth={276}
      ariaLabel="החבר הקטן שלי — בחירת חיה ופינוק"
      className={`rounded-2xl bg-[#f3f7f0]/[0.98] dark:bg-[#0b2119]/[0.98] backdrop-blur-xl border border-[#c3dbbf]/90 dark:border-emerald-700/50 shadow-[0_20px_54px_rgba(2,14,10,0.46)] p-3 space-y-2.5 ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#d7e5d4] dark:border-emerald-900/60">
        <div className="min-w-0">
          <div className="text-xs font-extrabold text-slate-900 dark:text-emerald-50 flex items-center gap-1.5">
            <span aria-hidden="true">{activePet.emoji}</span>
            <span className="truncate">{petVisible ? activePet.nameHe : 'מצב שקט פעיל'}</span>
          </div>
          <div className="text-[10.5px] text-emerald-800/80 dark:text-emerald-300/80">
            משחק קטן עם בונוס XP למתחם המשחקים
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {comboCount > 1 && petVisible && (
            <span className="px-1.5 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold tabular-nums">
              x{comboCount}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור חלון פנק חיה"
            className="w-6 h-6 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Pet Switcher (Strictly 1 active companion) */}
      <div className="space-y-1">
        <div className="text-[10.5px] font-bold text-slate-600 dark:text-emerald-200/80">
          בחר חבר אחד שילווה אותך:
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {COMPANION_PET_SPECS.map((spec) => {
            const selected = spec.id === petId;
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => {
                  onSelectPet(spec.id);
                  if (!petVisible) onTogglePetVisible();
                }}
                aria-pressed={selected}
                className={`h-12 rounded-xl border text-[11px] font-bold flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 cursor-pointer ${
                  selected
                    ? 'bg-emerald-600/18 dark:bg-emerald-500/22 border-[#0f5e43] dark:border-emerald-400 text-[#0f5e43] dark:text-emerald-200 shadow-xs'
                    : 'bg-white/60 dark:bg-[#081a14]/70 border-[#d5e3d2] dark:border-emerald-900/60 text-slate-700 dark:text-slate-200 hover:bg-emerald-500/10'
                }`}
              >
                <span aria-hidden="true" className="text-base leading-none">
                  {spec.emoji}
                </span>
                <span>{spec.shortLabelHe}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Play Toss Actions */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => handleThrow('mango')}
          className={`h-10 rounded-xl bg-amber-500/18 hover:bg-amber-500/28 dark:bg-amber-500/20 dark:hover:bg-amber-500/30 border border-amber-500/35 text-amber-900 dark:text-amber-200 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-transform active:scale-95 cursor-pointer ${
            recentThrow === 'mango' ? 'scale-95' : ''
          }`}
        >
          <span aria-hidden="true">🥭</span>
          <span>זרוק מנגו</span>
        </button>

        <button
          type="button"
          onClick={() => handleThrow('toy')}
          className={`h-10 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/24 dark:bg-emerald-500/20 dark:hover:bg-emerald-500/30 border border-emerald-600/30 text-[#0f5e43] dark:text-emerald-200 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-transform active:scale-95 cursor-pointer ${
            recentThrow === 'toy' ? 'scale-95' : ''
          }`}
        >
          <span aria-hidden="true">🎾</span>
          <span>זרוק כדור</span>
        </button>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#d7e5d4] dark:border-emerald-900/60">
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800/80 dark:text-emerald-300/75">
          <Sparkles className="w-3 h-3 text-amber-500" />
          תפיסה מזכה ב-+8 XP
        </span>

        <button
          type="button"
          onClick={onTogglePetVisible}
          className="h-7 px-2.5 rounded-lg bg-white/70 dark:bg-[#081a14]/75 hover:bg-emerald-500/12 border border-[#d5e3d2] dark:border-emerald-900/60 text-[10.5px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
        >
          {petVisible ? (
            <>
              <VolumeX className="w-3 h-3" />
              <span>מצב שקט</span>
            </>
          ) : (
            <>
              <Eye className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              <span>הצג חיה</span>
            </>
          )}
        </button>
      </div>
    </AnchoredBottomPopover>
  );
}

