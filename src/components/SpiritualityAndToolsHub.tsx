import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Compass, Sparkles } from 'lucide-react';
import type { DailyUtilitySectionId, HoroscopeSignId } from '../types/portalSuite';
import type { LivePrayerAlertKey } from '../data/prayers';
import { HoroscopeHub } from './HoroscopeHub';
import { DailyPasukAndRabbiCard } from './DailyPasukAndRabbiCard';
import { PrayersTraditionSubmodule } from './PrayersTraditionSubmodule';
import { MysticAndToolsSubmodule } from './MysticAndToolsSubmodule';

export type SpiritualityModuleId = 'horoscope' | 'tradition' | 'mystic_tools';

const MODULES: {
  id: SpiritualityModuleId;
  labelHe: string;
  subtitleHe: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'horoscope',
    labelHe: 'הורוסקופ',
    subtitleHe: '12 מזלות · יומי, שנתי ופרופיל',
    icon: Sparkles,
  },
  {
    id: 'tradition',
    labelHe: 'תפילה ומסורת',
    subtitleHe: 'סידור, תהילים, זמנים ומצפן',
    icon: BookOpen,
  },
  {
    id: 'mystic_tools',
    labelHe: 'כלים ומיסטיקה',
    subtitleHe: 'טארוט, גימטריה, שמות, נתב״ג ודילים',
    icon: Compass,
  },
];

interface SpiritualityAndToolsHubProps {
  initialModule?: SpiritualityModuleId;
  initialSign?: HoroscopeSignId;
  initialUtilitySection?: DailyUtilitySectionId;
  initialPrayerContext?: LivePrayerAlertKey | null;
  prayerContextNonce?: number;
  selectedCity: string;
  onChangeCity: (city: string) => void;
  currentUserName: string;
  onOpenParashaDiscussion: (parashaNameHe: string) => void;
  onOpenNews: () => void;
  onBackHome: () => void;
  onNotify: (msg: string) => void;
  onSelectAuthor?: (authorName: string) => void;
  onActiveModuleChange?: (mod: SpiritualityModuleId) => void;
}

export const SpiritualityAndToolsHub: React.FC<SpiritualityAndToolsHubProps> = ({
  initialModule = 'horoscope',
  initialSign = 'cancer',
  initialUtilitySection,
  initialPrayerContext = null,
  prayerContextNonce = 0,
  selectedCity,
  onChangeCity,
  currentUserName,
  onOpenParashaDiscussion,
  onOpenNews,
  onBackHome,
  onNotify,
  onSelectAuthor,
  onActiveModuleChange,
}) => {
  const [activeModule, setActiveModule] = useState<SpiritualityModuleId>(initialModule);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setActiveModule(initialModule);
  }, [initialModule]);

  useEffect(() => {
    onActiveModuleChange?.(activeModule);
  }, [activeModule, onActiveModuleChange]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 75) return;
    const idx = MODULES.findIndex((m) => m.id === activeModule);
    const nextIdx = delta > 0 ? Math.min(MODULES.length - 1, idx + 1) : Math.max(0, idx - 1);
    if (nextIdx !== idx) {
      setActiveModule(MODULES[nextIdx].id);
    }
  };

  return (
    <div
      dir="rtl"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="max-w-5xl mx-auto space-y-4"
    >
      {/* Compact Frosted-Glass Module Switcher Bar (No Stacked White Boxes) */}
      <header className="rounded-2xl bg-white/70 dark:bg-[#0c1124]/75 backdrop-blur-md border border-indigo-200/50 dark:border-indigo-400/20 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5 shadow-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-indigo-600 dark:text-violet-300 shrink-0" />
          <span className="text-sm font-bold text-slate-900 dark:text-white whitespace-nowrap">
            רוחניות וכלים
          </span>
        </div>

        <div
          role="tablist"
          aria-label="תתי-מתחמים ברוחניות וכלים"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-indigo-950/[0.05] dark:bg-white/[0.06] border border-indigo-200/45 dark:border-indigo-300/15 overflow-x-auto max-w-full no-scrollbar"
        >
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            const active = activeModule === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveModule(mod.id)}
                className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-l from-indigo-600 to-violet-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-violet-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{mod.labelHe}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Active Sub-Module (Clean One-Page View) */}
      {activeModule === 'horoscope' && (
        <HoroscopeHub
          initialSign={initialSign}
          currentUserName={currentUserName}
          currentUserCity={selectedCity}
          onBackHome={onBackHome}
          onNotify={onNotify}
          onSelectAuthor={onSelectAuthor}
        />
      )}

      {activeModule === 'tradition' && (
        <div className="space-y-4">
          <DailyPasukAndRabbiCard onNotify={onNotify} />
          <PrayersTraditionSubmodule
            selectedCity={selectedCity}
            onChangeCity={onChangeCity}
            onOpenParashaDiscussion={onOpenParashaDiscussion}
            onNotify={onNotify}
            initialPrayerContext={initialPrayerContext}
            prayerContextNonce={prayerContextNonce}
            initialSubTab={
              initialPrayerContext
                ? 'siddur'
                : initialUtilitySection === 'shabbat'
                  ? 'zmanim'
                  : 'siddur'
            }
          />
        </div>
      )}

      {activeModule === 'mystic_tools' && (
        <MysticAndToolsSubmodule
          initialUtilitySection={initialUtilitySection}
          selectedCity={selectedCity}
          onChangeCity={onChangeCity}
          currentUserName={currentUserName}
          onOpenHoroscope={() => setActiveModule('horoscope')}
          onOpenNews={onOpenNews}
          onBackHome={onBackHome}
          onNotify={onNotify}
          onSelectAuthor={onSelectAuthor}
        />
      )}
    </div>
  );
};
