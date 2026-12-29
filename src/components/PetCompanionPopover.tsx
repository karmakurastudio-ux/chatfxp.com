import { useEffect, useRef, useState } from 'react';
import { VolumeX, Eye, Heart, Sparkles, X } from 'lucide-react';
import {
  COMPANION_PET_SPECS,
  emitPetCuddle,
  getCompanionPetSpec,
  getPetLevelInfo,
  loadPetXp,
  normalizeCompanionPetId,
  subscribePetXp,
  type CompanionPetId,
  type CompanionPetSpec,
} from '../utils/petCompanion';
import { AnchoredBottomPopover } from './AnchoredBottomPopover';

interface PetCompanionPopoverProps {
  open: boolean;
  onClose: () => void;
  anchorEl?: HTMLElement | null;
  petId: CompanionPetId | string;
  onSelectPet: (petId: CompanionPetId) => void;
  petVisible: boolean;
  onTogglePetVisible: () => void;
  onEnsurePetVisible?: () => void;
  onThrowTreat: (treat: 'mango' | 'toy') => void;
  onPetCuddle?: () => void;
  comboCount: number;
  className?: string;
}

function CompanionBadgeIcon({ spec }: { spec: CompanionPetSpec }) {
  const symbol = spec.emoji && spec.emoji.trim().length > 0 ? spec.emoji : spec.shortLabelHe.slice(0, 2);
  return (
    <span
      aria-hidden="true"
      className="inline-flex items-center justify-center w-6 h-6 rounded-[3px] bg-neutral-100/90 dark:bg-white/[0.08] text-[15px] leading-none shrink-0"
    >
      {symbol}
    </span>
  );
}

/**
 * Compact solid popover opened from the companion pet dock trigger.
 * Rendered in a top-layer portal anchored directly above its trigger button,
 * with zero backdrop blur so users keep interacting with the live feed.
 */
export function PetCompanionPopover({
  open,
  onClose,
  anchorEl = null,
  petId,
  onSelectPet,
  petVisible,
  onTogglePetVisible,
  onEnsurePetVisible,
  onThrowTreat,
  onPetCuddle,
  comboCount,
  className = '',
}: PetCompanionPopoverProps) {
  const [recentAction, setRecentAction] = useState<'mango' | 'toy' | 'pet' | null>(null);
  const [petXp, setPetXp] = useState<number>(() => loadPetXp());
  const [heartBurst, setHeartBurst] = useState(false);
  const actionTimerRef = useRef<number | null>(null);
  const heartTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setPetXp(loadPetXp());
    return subscribePetXp(setPetXp);
  }, []);

  useEffect(() => {
    return () => {
      if (actionTimerRef.current !== null) window.clearTimeout(actionTimerRef.current);
      if (heartTimerRef.current !== null) window.clearTimeout(heartTimerRef.current);
    };
  }, []);

  const normalizedPetId = normalizeCompanionPetId(petId);
  const activePet = getCompanionPetSpec(normalizedPetId);
  const levelInfo = getPetLevelInfo(petXp);

  const ensureVisible = () => {
    if (petVisible) return;
    if (onEnsurePetVisible) {
      onEnsurePetVisible();
    } else {
      onTogglePetVisible();
    }
  };

  const scheduleAfterVisible = (fn: () => void) => {
    if (petVisible) {
      fn();
      return;
    }
    ensureVisible();
    window.requestAnimationFrame(() => {
      fn();
    });
  };

  const handleSelectPet = (nextId: CompanionPetId) => {
    const safeId = normalizeCompanionPetId(nextId);
    ensureVisible();
    onSelectPet(safeId);
  };

  const handleThrow = (treat: 'mango' | 'toy') => {
    scheduleAfterVisible(() => {
      onThrowTreat(treat);
    });
    setRecentAction(treat);
    if (actionTimerRef.current !== null) window.clearTimeout(actionTimerRef.current);
    actionTimerRef.current = window.setTimeout(() => setRecentAction(null), 450);
  };

  const handleCuddle = () => {
    scheduleAfterVisible(() => {
      if (onPetCuddle) {
        onPetCuddle();
      } else {
        emitPetCuddle();
      }
    });
    setRecentAction('pet');
    setHeartBurst(true);
    if (actionTimerRef.current !== null) window.clearTimeout(actionTimerRef.current);
    if (heartTimerRef.current !== null) window.clearTimeout(heartTimerRef.current);
    actionTimerRef.current = window.setTimeout(() => setRecentAction(null), 450);
    heartTimerRef.current = window.setTimeout(() => setHeartBurst(false), 900);
  };

  return (
    <AnchoredBottomPopover
      open={open}
      onClose={onClose}
      anchorEl={anchorEl}
      preferredWidth={324}
      ariaLabel="חבר שילווה אותך — בחירת חיה ופינוק"
      className={`rounded-[8px] bg-white dark:bg-[#1c1c1e] border border-neutral-200/80 dark:border-white/12 shadow-[0_16px_40px_rgba(0,0,0,0.22)] p-3.5 space-y-3 ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-neutral-200/70 dark:border-white/10">
        <div className="min-w-0">
          <div className="text-[13px] font-bold leading-tight text-neutral-900 dark:text-white flex items-center gap-1.5">
            <CompanionBadgeIcon spec={activePet} />
            <span className="truncate">{petVisible ? activePet.nameHe : 'מצב שקט פעיל'}</span>
            {heartBurst && (
              <span aria-hidden="true" className="text-rose-500 text-xs animate-bounce">
                ❤️
              </span>
            )}
          </div>
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
            חבר שילווה אותך לאורך הגלישה
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {comboCount > 1 && petVisible && (
            <span className="px-1.5 py-0.5 rounded-[3px] bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[10px] font-bold tabular-nums">
              x{comboCount}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור חלון החבר המלווה"
            className="w-7 h-7 rounded-[4px] inline-flex items-center justify-center text-neutral-500 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Pet Switcher (10 companions in a scrollable responsive RTL grid) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-neutral-600 dark:text-neutral-300">
          <span>בחר חבר שילווה אותך:</span>
          <span className="text-[10px] tabular-nums text-neutral-400 dark:text-neutral-500">
            {COMPANION_PET_SPECS.length} חברים
          </span>
        </div>
        <div
          dir="rtl"
          className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[192px] overflow-y-auto pl-0.5"
        >
          {COMPANION_PET_SPECS.map((spec) => {
            const selected = spec.id === normalizedPetId;
            return (
              <button
                key={spec.id}
                type="button"
                data-companion-id={spec.id}
                onClick={() => handleSelectPet(spec.id)}
                aria-pressed={selected}
                style={
                  selected
                    ? {
                        borderColor: 'var(--theme-accent)',
                        backgroundColor: 'var(--theme-accent-soft)',
                      }
                    : undefined
                }
                className={`h-12 px-1.5 rounded-[5px] border text-[11px] font-bold flex flex-col items-center justify-center gap-0.5 transition-colors duration-150 active:scale-[0.98] cursor-pointer ${
                  selected
                    ? 'text-[var(--theme-accent-text)]'
                    : 'bg-neutral-50 dark:bg-white/[0.04] border-neutral-200/70 dark:border-white/10 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/[0.08]'
                }`}
              >
                <span aria-hidden="true" className="text-base leading-none">
                  {spec.emoji || '🐾'}
                </span>
                <span className="truncate max-w-full leading-tight">{spec.shortLabelHe}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Play & Affection Actions (Mango · Ball · Pet/Cuddle) */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => handleThrow('mango')}
          className={`h-9 rounded-[5px] bg-amber-500/12 hover:bg-amber-500/20 dark:bg-amber-500/18 dark:hover:bg-amber-500/28 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-[11.5px] font-bold inline-flex items-center justify-center gap-1 transition-all duration-150 active:scale-[0.98] cursor-pointer ${
            recentAction === 'mango' ? 'scale-95' : ''
          }`}
        >
          <span aria-hidden="true">🥭</span>
          <span>זרוק מנגו</span>
        </button>

        <button
          type="button"
          onClick={() => handleThrow('toy')}
          className={`h-9 rounded-[5px] bg-emerald-500/12 hover:bg-emerald-500/20 dark:bg-emerald-500/18 dark:hover:bg-emerald-500/28 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-[11.5px] font-bold inline-flex items-center justify-center gap-1 transition-all duration-150 active:scale-[0.98] cursor-pointer ${
            recentAction === 'toy' ? 'scale-95' : ''
          }`}
        >
          <span aria-hidden="true">🎾</span>
          <span>זרוק כדור</span>
        </button>

        <button
          type="button"
          onClick={handleCuddle}
          className={`h-9 rounded-[5px] bg-rose-500/12 hover:bg-rose-500/20 dark:bg-rose-500/18 dark:hover:bg-rose-500/28 border border-rose-500/30 text-rose-700 dark:text-rose-200 text-[11.5px] font-bold inline-flex items-center justify-center gap-1 transition-all duration-150 active:scale-[0.98] cursor-pointer ${
            recentAction === 'pet' ? 'scale-95' : ''
          }`}
        >
          <Heart className="w-3.5 h-3.5 fill-current shrink-0" />
          <span>ליטוף</span>
        </button>
      </div>

      {/* Slim XP Progress Bar tied to +8 XP catch bonus (persisted in localStorage) */}
      <div className="rounded-[5px] bg-neutral-50 dark:bg-white/[0.04] border border-neutral-200/70 dark:border-white/10 px-2.5 py-2 space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 font-bold text-neutral-800 dark:text-neutral-100">
            <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
            <span>רמה {levelInfo.level}</span>
          </span>
          <span
            dir="ltr"
            className="font-mono tabular-nums text-[10.5px] font-semibold text-neutral-500 dark:text-neutral-400"
          >
            {levelInfo.xpInLevel} / {levelInfo.xpPerLevel} XP
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={levelInfo.xpInLevel}
          aria-valuemin={0}
          aria-valuemax={levelInfo.xpPerLevel}
          aria-label={`התקדמות לרמה ${levelInfo.level + 1}`}
          className="h-1.5 w-full rounded-[2px] bg-neutral-200/80 dark:bg-white/10 overflow-hidden"
        >
          <div
            style={{
              width: `${Math.max(levelInfo.progressPct, levelInfo.totalXp > 0 ? 6 : 0)}%`,
              backgroundColor: 'var(--theme-accent)',
            }}
            className="h-full rounded-[2px] transition-[width] duration-300 ease-out"
          />
        </div>
      </div>

      {/* Footer: +8 XP hint & Quiet Mode toggle */}
      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-neutral-200/70 dark:border-white/10">
        <span className="text-[10.5px] font-medium text-neutral-500 dark:text-neutral-400">
          תפיסה מזכה ב-+8 XP
        </span>

        <button
          type="button"
          onClick={onTogglePetVisible}
          className="h-7 px-2.5 rounded-[4px] bg-neutral-100 dark:bg-white/[0.08] hover:bg-neutral-200/70 dark:hover:bg-white/15 border border-neutral-200/70 dark:border-white/10 text-[11px] font-bold text-neutral-700 dark:text-neutral-200 inline-flex items-center gap-1 transition-colors active:scale-[0.98] cursor-pointer"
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
