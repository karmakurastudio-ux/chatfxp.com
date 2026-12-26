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
      className={`rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] shadow-[0_20px_54px_rgba(2,14,10,0.42)] p-3 space-y-2.5 text-[var(--text-primary)] ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--border)]">
        <div className="min-w-0">
          <div className="text-xs font-extrabold text-[var(--text-primary)] flex items-center gap-1.5">
            <span aria-hidden="true">{activePet.emoji}</span>
            <span className="truncate">{petVisible ? activePet.nameHe : 'מצב שקט פעיל'}</span>
          </div>
          <div className="text-[10.5px] text-[var(--text-secondary)]">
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
            className="w-6 h-6 rounded-lg inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Pet Switcher (Strictly 1 active companion) */}
      <div className="space-y-1">
        <div className="text-[10.5px] font-bold text-[var(--text-secondary)]">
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
                style={
                  selected
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent)',
                        color: 'var(--theme-accent-text)',
                      }
                    : undefined
                }
                className={`h-12 rounded-xl border text-[11px] font-bold flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 cursor-pointer ${
                  selected
                    ? 'shadow-xs'
                    : 'bg-[var(--surface-muted)] border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--accent)]'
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
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'color-mix(in srgb, var(--accent) 35%, transparent)',
            color: 'var(--theme-accent-text)',
          }}
          className={`h-10 rounded-xl border text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-transform active:scale-95 cursor-pointer hover:opacity-90 ${
            recentThrow === 'toy' ? 'scale-95' : ''
          }`}
        >
          <span aria-hidden="true">🎾</span>
          <span>זרוק כדור</span>
        </button>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--border)]">
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--text-secondary)]">
          <Sparkles className="w-3 h-3 text-amber-500" />
          תפיסה מזכה ב-+8 XP
        </span>

        <button
          type="button"
          onClick={onTogglePetVisible}
          className="h-7 px-2.5 rounded-lg bg-[var(--surface-muted)] hover:opacity-90 border border-[var(--border)] text-[10.5px] font-bold text-[var(--text-primary)] inline-flex items-center gap-1 transition-colors cursor-pointer"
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

