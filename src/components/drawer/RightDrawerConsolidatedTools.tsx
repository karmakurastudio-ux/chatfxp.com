import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, Sparkles } from 'lucide-react';
import type { SubsiteId } from '../../types/portal';
import type { TraditionLevel } from '../../types/portalSuite';

export interface RightDrawerConsolidatedToolsProps {
  traditionLevel?: TraditionLevel;
  /** Compact 60px icon-only rail mode (desktop PortalHomeHub right rail) */
  iconOnly?: boolean;
  /** Visual variant to blend seamlessly with PortalHubsDrawer or PortalHomeHub sticky rail */
  variant?: 'drawer' | 'rail';
  activeSubsite?: SubsiteId;
  activeSpiritualityModule?: 'horoscope' | 'tradition' | 'mystic_tools' | null;
  onSelectSubsite: (subsite: SubsiteId) => void;
  onOpenHoroscope?: () => void;
  onOpenTradition?: () => void;
  onOpenMysticTools?: () => void;
  onOpenAirportLoad?: () => void;
  onAfterNavigate?: () => void;
}

interface ConsolidatedDrawerItem {
  id: string;
  labelHe: string;
  group: 'tradition' | 'utility' | 'mystic';
  badgeHe?: string;
  onClick: () => void;
}

/**
 * Right-Hand "מתחמי הפורטל" Collapsible Sub-Items (Consolidated from removed Mega-Menu Overlay).
 *
 * Strictly includes ONLY the 6 unique items moved into the right drawer:
 * - הורוסקופ יומי ושנתי
 * - טארוט יומי ומחשבון גימטריה
 * - סידור, תהילים, עומר ומצפן
 * - זמני כניסת שבת וזמני היום
 * - מד עומס בנתב״ג
 * - שליש · היכרויות למגזר הדתי
 *
 * Modal-bound items (לוח שנה וחגים, תחזית מלאה, שווקים ומניות, מכ״מים ו-SpaceX, לייב מהעולם)
 * are intentionally NOT duplicated here — they remain exclusively in the bottom-bar LiveElaborationModal.
 */
export const RightDrawerConsolidatedTools: React.FC<RightDrawerConsolidatedToolsProps> = ({
  traditionLevel = 'secular',
  iconOnly = false,
  variant = 'drawer',
  activeSubsite,
  activeSpiritualityModule = null,
  onSelectSubsite,
  onOpenHoroscope,
  onOpenTradition,
  onOpenMysticTools,
  onOpenAirportLoad,
  onAfterNavigate,
}) => {
  const isTraditionalOrObservant =
    traditionLevel === 'traditional' || traditionLevel === 'observant';
  const [expanded, setExpanded] = useState(Boolean(activeSpiritualityModule));

  const items = useMemo<ConsolidatedDrawerItem[]>(() => {
    const run = (fn?: () => void) => {
      fn?.();
      onAfterNavigate?.();
    };

    const traditionItems: ConsolidatedDrawerItem[] = [
      ...(onOpenTradition
        ? [
            {
              id: 'siddur-tehillim',
              labelHe: 'סידור, תהילים, עומר ומצפן',
              group: 'tradition' as const,
              badgeHe: isTraditionalOrObservant ? 'מומלץ' : undefined,
              onClick: () => run(onOpenTradition),
            },
            {
              id: 'shabbat-zmanim',
              labelHe: 'זמני כניסת שבת וזמני היום',
              group: 'tradition' as const,
              onClick: () => run(onOpenTradition),
            },
          ]
        : []),
      {
        id: 'shlish-dating',
        labelHe: 'שליש · היכרויות למגזר הדתי',
        group: 'tradition',
        badgeHe: isTraditionalOrObservant ? 'מסורתי' : undefined,
        onClick: () => run(() => onSelectSubsite('shlish')),
      },
    ];

    const utilityItems: ConsolidatedDrawerItem[] = onOpenAirportLoad
      ? [
          {
            id: 'airport-load',
            labelHe: 'מד עומס בנתב״ג',
            group: 'utility',
            onClick: () => run(onOpenAirportLoad),
          },
        ]
      : [];

    const mysticItems: ConsolidatedDrawerItem[] = [
      ...(onOpenHoroscope
        ? [
            {
              id: 'horoscope',
              labelHe: 'הורוסקופ יומי ושנתי',
              group: 'mystic' as const,
              onClick: () => run(onOpenHoroscope),
            },
          ]
        : []),
      ...(onOpenMysticTools
        ? [
            {
              id: 'tarot-gematria',
              labelHe: 'טארוט יומי ומחשבון גימטריה',
              group: 'mystic' as const,
              onClick: () => run(onOpenMysticTools),
            },
          ]
        : []),
    ];

    // Respect user.traditionLevel: prioritize Torah/Zmanim/Shlish for traditional & observant users
    if (traditionLevel === 'observant') {
      return [...traditionItems, ...utilityItems, ...mysticItems];
    }
    if (traditionLevel === 'traditional') {
      return [...traditionItems, ...utilityItems, ...mysticItems];
    }
    return [...mysticItems, ...utilityItems, ...traditionItems];
  }, [
    traditionLevel,
    isTraditionalOrObservant,
    onSelectSubsite,
    onOpenHoroscope,
    onOpenTradition,
    onOpenMysticTools,
    onOpenAirportLoad,
    onAfterNavigate,
  ]);

  if (items.length === 0) return null;

  const sectionTitle = isTraditionalOrObservant
    ? 'מסורת, זמנים וכלים שימושיים'
    : 'רוחניות, זמנים וכלים שימושיים';

  if (iconOnly) {
    return (
      <button
        type="button"
        onClick={() => {
          if (isTraditionalOrObservant && onOpenTradition) onOpenTradition();
          else if (onOpenHoroscope) onOpenHoroscope();
          else if (onOpenTradition) onOpenTradition();
          onAfterNavigate?.();
        }}
        title={sectionTitle}
        aria-label={sectionTitle}
        className="w-full rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center justify-center p-1.5 transition-colors"
      >
        <span className="w-8 h-8 rounded-xl bg-purple-100/80 dark:bg-purple-950/45 text-purple-700 dark:text-purple-300 flex items-center justify-center shrink-0">
          <Sparkles className="w-4 h-4" />
        </span>
      </button>
    );
  }

  return (
    <div
      className={`w-full max-w-full overflow-x-hidden ${
        variant === 'drawer'
          ? 'pt-2 border-t border-emerald-950/10 dark:border-emerald-200/12'
          : 'pt-1'
      }`}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className={
          variant === 'rail'
            ? 'w-full px-2 py-1.5 rounded-xl hover:bg-[#eaece4] dark:hover:bg-[#11241e] flex items-center justify-between gap-2 text-right transition-colors'
            : 'w-full px-2 py-1.5 rounded-xl flex items-center justify-between text-[11.5px] font-bold text-slate-800 dark:text-slate-100 hover:bg-white/65 dark:hover:bg-[#132922] transition-colors'
        }
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          {variant === 'rail' ? (
            <span className="w-8 h-8 rounded-xl bg-purple-100/80 dark:bg-purple-950/45 text-purple-700 dark:text-purple-300 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
          ) : (
            <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
          )}
          <span
            className={
              variant === 'rail'
                ? 'text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate'
                : 'truncate'
            }
          >
            {sectionTitle}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0 transition-transform ${
            expanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      {expanded && (
        <div
          className={
            variant === 'rail'
              ? 'pr-9 pl-1.5 pt-0.5 pb-1 space-y-0.5 overflow-x-hidden'
              : 'mt-1 px-1 mr-3 border-r border-emerald-950/15 dark:border-emerald-200/20 space-y-0.5 overflow-x-hidden'
          }
        >
          {items.map((item) => {
            const isActiveItem =
              (item.id === 'horoscope' && activeSpiritualityModule === 'horoscope') ||
              ((item.id === 'siddur-tehillim' || item.id === 'shabbat-zmanim') &&
                activeSpiritualityModule === 'tradition') ||
              ((item.id === 'tarot-gematria' || item.id === 'airport-load') &&
                activeSpiritualityModule === 'mystic_tools') ||
              (item.id === 'shlish-dating' && activeSubsite === 'shlish');

            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                aria-current={isActiveItem ? 'page' : undefined}
                className={`relative overflow-hidden w-full min-h-[32px] px-2.5 py-1 rounded-lg text-right text-xs flex items-center justify-between gap-1.5 transition-all duration-150 ${
                  isActiveItem
                    ? "bg-emerald-500/20 border border-emerald-500/45 dark:border-emerald-400/35 text-emerald-950 dark:text-white shadow-[0_0_14px_rgba(16,185,129,0.24)] font-semibold before:content-[''] before:absolute before:right-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-l-full before:bg-emerald-500 dark:before:bg-emerald-400 before:shadow-[0_0_10px_rgba(52,211,153,0.95)]"
                    : 'border border-transparent font-medium text-slate-800 dark:text-slate-100 hover:bg-emerald-500/10 dark:hover:bg-emerald-400/12 hover:text-[#0f5e43] dark:hover:text-emerald-200 hover:shadow-[0_0_10px_rgba(16,185,129,0.16)]'
                }`}
              >
                <span className="truncate">{item.labelHe}</span>
                <span className="inline-flex items-center gap-1 shrink-0">
                  {item.badgeHe && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-[9.5px] font-bold text-amber-800 dark:text-amber-300">
                      {item.badgeHe}
                    </span>
                  )}
                  <ChevronLeft className={`w-3 h-3 shrink-0 ${isActiveItem ? 'opacity-100' : 'opacity-55'}`} />
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
