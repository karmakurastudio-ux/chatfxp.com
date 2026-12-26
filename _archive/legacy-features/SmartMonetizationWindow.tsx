import { ArrowUpLeft } from 'lucide-react';
import type { SmartPlacementSlot } from '../config/monetization';

interface SmartMonetizationWindowProps {
  slot: SmartPlacementSlot;
  onAction: (targetUrl: string) => void;
}

export function SmartMonetizationWindow({ slot, onAction }: SmartMonetizationWindowProps) {
  return (
    <section
      aria-label={slot.labelHe}
      data-portal-spotlight={slot.slotId}
      className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <span>{slot.labelHe}</span>
        <span className="font-mono">{slot.partnerName}</span>
      </div>
      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
        {slot.titleHe}
      </h4>
      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
        {slot.subtitleHe}
      </p>
      <button
        type="button"
        onClick={() => onAction(slot.targetUrl)}
        className="w-full h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-900 dark:text-slate-100 text-xs font-medium inline-flex items-center justify-between transition-colors"
      >
        <span>{slot.ctaHe}</span>
        <ArrowUpLeft className="w-3.5 h-3.5" />
      </button>
    </section>
  );
}
