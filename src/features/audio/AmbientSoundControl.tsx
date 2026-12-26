import { forwardRef } from 'react';
import { Volume2, VolumeX, Waves, X } from 'lucide-react';
import {
  AmbientNatureInlineControls,
  SoundBarsIndicator,
  type AmbientPrefs,
  type SoundboardPresetId,
} from '../../components/AmbientNaturePopover';
import { useLocale } from '../../core/locale/LocaleContext';
import { useUIStore } from '../../core/store/useUIStore';
import { AnchoredPopover } from '../../shared/ui/AnchoredPopover';

export interface AmbientNatureController {
  prefs: AmbientPrefs;
  anyActive: boolean;
  updatePrefs: (patch: Partial<AmbientPrefs>) => void;
  toggleMaster: () => void;
  applyPreset: (preset: SoundboardPresetId) => void;
  triggerSfx: (kind: 'bird' | 'chime' | 'pop') => void;
}

interface AmbientSoundTriggerProps {
  ambient: AmbientNatureController;
}

/**
 * Unified Ambient Audio split control for the desktop bottom dock.
 * Replaces all legacy ambient audio state with the single ambientNature WebAudio engine.
 */
export const AmbientSoundTrigger = forwardRef<HTMLButtonElement, AmbientSoundTriggerProps>(
  function AmbientSoundTrigger({ ambient }, ref) {
    const { region } = useLocale();
    const isEn = region.language === 'en';
    const { activePopup, togglePopup } = useUIStore();
    const open = activePopup === 'sounds';

    return (
      <div
        className="inline-flex items-center rounded-xl overflow-hidden border shrink-0"
        style={{
          borderColor: 'color-mix(in srgb, var(--accent) 30%, transparent)',
          backgroundColor: 'var(--accent-soft)',
        }}
      >
        <button
          ref={ref}
          type="button"
          data-dock-popover-trigger="sounds"
          onClick={(e) => togglePopup('sounds', e.currentTarget)}
          aria-expanded={open}
          title={isEn ? 'Ambient Nature Sounds' : 'קולות וציפורים'}
          style={
            open
              ? { backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }
              : { color: 'var(--theme-accent-text)' }
          }
          className="h-9 px-2.5 text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer hover:opacity-90"
        >
          <SoundBarsIndicator active={ambient.anyActive} />
          <span className="hidden lg:inline">{isEn ? 'Nature Sounds' : 'קולות וציפורים'}</span>
        </button>
        <button
          type="button"
          onClick={() => ambient.toggleMaster()}
          aria-label={
            ambient.anyActive
              ? isEn ? 'Mute ambient sounds' : 'השתק קולות רקע וציפורים'
              : isEn ? 'Unmute ambient sounds' : 'הפעל קולות רקע וציפורים'
          }
          title={
            ambient.anyActive
              ? isEn ? 'Click to mute ambient sounds' : 'השתק קולות רקע וציפורים בלחיצה'
              : isEn ? 'Click to resume ambient sounds' : 'הפעל מחדש קולות רקע וציפורים'
          }
          style={{
            borderColor: 'color-mix(in srgb, var(--accent) 25%, transparent)',
            ...(ambient.anyActive ? { color: 'var(--theme-accent-text)' } : {}),
          }}
          className={`h-9 w-8 border-s inline-flex items-center justify-center transition-colors cursor-pointer ${
            ambient.anyActive
              ? 'hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300'
              : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
          }`}
        >
          {ambient.anyActive ? (
            <Volume2 className="w-3.5 h-3.5" />
          ) : (
            <VolumeX className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    );
  },
);

interface AmbientSoundPopoverProps {
  open: boolean;
  anchorEl: HTMLElement | null;
  onClose: () => void;
  ambient: AmbientNatureController;
}

/**
 * Anchored bottom-dock popover for Ambient Nature Sounds.
 * Zero background blur, semantic CSS variables, anchored directly above trigger.
 */
export function AmbientSoundPopover({
  open,
  anchorEl,
  onClose,
  ambient,
}: AmbientSoundPopoverProps) {
  const { region } = useLocale();
  const isEn = region.language === 'en';

  return (
    <AnchoredPopover
      open={open}
      onClose={onClose}
      anchorEl={anchorEl}
      preferredWidth={340}
      ariaLabel={isEn ? 'Ambient Nature Sounds' : 'קולות וציפורים'}
      className="rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] shadow-[0_20px_50px_rgba(15,23,42,0.22)] p-3.5 space-y-2.5 text-[var(--text-primary)]"
    >
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--border)]">
        <span className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-extrabold text-[var(--text-primary)]">
          <Waves className="w-4 h-4 text-[var(--accent)]" />
          <span>{isEn ? 'Ambient Nature Sounds' : 'קולות וציפורים'}</span>
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={isEn ? 'Close ambient sounds' : 'סגור קולות וציפורים'}
          className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="overflow-y-auto">
        <AmbientNatureInlineControls
          prefs={ambient.prefs}
          updatePrefs={ambient.updatePrefs}
          toggleMaster={ambient.toggleMaster}
          applyPreset={ambient.applyPreset}
          triggerSfx={ambient.triggerSfx}
        />
      </div>
    </AnchoredPopover>
  );
}
