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
      {/* Centered Luminous Spotlight Carousel Header for the Dedicated "רוחניות וכלים" Tab */}
      <header className="rounded-3xl bg-white/90 dark:bg-[#0a1922]/90 backdrop-blur-xl border border-white/75 dark:border-sky-500/20 px-4 py-3.5 shadow-sm">
        <div className="flex flex-col items-center text-center gap-2.5">
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white">
              רוחניות וכלים · chatfxp
            </h1>
            <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
              הורוסקופ מעמיק, סידור ותהילים, זמני היום ומצפן ירושלים, טארוט, גימטריה וכלים יומיים
            </p>
          </div>

          <div
            role="tablist"
            aria-label="תתי-מתחמים ברוחניות וכלים"
            className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-slate-100/90 dark:bg-[#0e202c] border border-slate-200/80 dark:border-sky-900/50 overflow-x-auto max-w-full"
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
                  className={`min-h-[42px] px-3.5 sm:px-5 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
                    active
                      ? mod.id === 'horoscope'
                        ? 'spotlight-tab-purple'
                        : 'spotlight-tab-crystal'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{mod.labelHe}</span>
                </button>
              );
            })}
          </div>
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
