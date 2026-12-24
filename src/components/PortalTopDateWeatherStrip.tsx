import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudRain,
  CloudSun,
  Compass,
  MapPin,
  Radio,
  Sparkles,
  Sun,
  Wind,
} from 'lucide-react';
import { ISRAEL_CITIES } from '../types/portal';
import type { DailyUtilitySectionId, LocalizedWeatherInfo } from '../types/portalSuite';
import { useLocationContext } from '../contexts/LocationContext';
import { fetchLocalizedWeather, getDualDateInfo } from '../services/portalUtilitiesService';

interface PortalTopDateWeatherStripProps {
  selectedCity: string;
  onChangeCity: (city: string) => void;
  megaMenuOpen: boolean;
  onToggleMegaMenu: () => void;
  onOpenHoroscope: () => void;
  onOpenUtilities: (section?: DailyUtilitySectionId) => void;
  onOpenNews: () => void;
}

function WeatherGlyph({ icon }: { icon: LocalizedWeatherInfo['icon'] }) {
  switch (icon) {
    case 'rain':
      return <CloudRain className="w-3.5 h-3.5 text-sky-500 shrink-0" />;
    case 'cloud':
      return <Cloud className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300 shrink-0" />;
    case 'partly':
      return <CloudSun className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
    case 'wind':
      return <Wind className="w-3.5 h-3.5 text-teal-500 shrink-0" />;
    default:
      return <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
  }
}

export const PortalTopDateWeatherStrip: React.FC<PortalTopDateWeatherStripProps> = ({
  selectedCity,
  onChangeCity,
  megaMenuOpen,
  onToggleMegaMenu,
  onOpenHoroscope,
  onOpenUtilities,
  onOpenNews,
}) => {
  const { location } = useLocationContext();
  const dualDate = useMemo(() => getDualDateInfo(), []);
  const [weather, setWeather] = useState<LocalizedWeatherInfo | null>(null);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchLocalizedWeather(selectedCity || location.displayLabel).then((data) => {
      if (active) setWeather(data);
    });
    return () => {
      active = false;
    };
  }, [selectedCity, location.displayLabel]);

  const shortCityLabel = (
    location.displayLabel ||
    weather?.city ||
    selectedCity ||
    location.country ||
    'ישראל'
  ).split('-')[0];

  return (
    <div
      dir="rtl"
      className="relative z-40 w-full bg-[#f4f7f2]/92 dark:bg-[#06130f]/94 backdrop-blur-xl border-b border-[#dde3d8] dark:border-[#183028] text-[11.5px] text-slate-700 dark:text-slate-200"
    >
      <div className="max-w-[1880px] mx-auto px-3 sm:px-5 h-8 flex items-center justify-between gap-2">
        {/* RTL Start (Right): Dual Hebrew + Gregorian Date & Live Weather */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onOpenUtilities('calendar')}
            className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100 hover:text-[#0f5e43] dark:hover:text-emerald-300 transition-colors whitespace-nowrap truncate"
            title="פתח לוח שנה עברי-לועזי ולוח חופשות"
          >
            <span>{dualDate.formattedStripHe}</span>
          </button>

          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600 select-none">
            ·
          </span>

          {/* City Weather Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setCityPickerOpen((v) => !v)}
              aria-expanded={cityPickerOpen}
              title="לחץ להחלפת עיר למזג אוויר וזמני שבת"
              className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-100 hover:text-[#0f5e43] dark:hover:text-emerald-300 transition-colors whitespace-nowrap"
            >
              <WeatherGlyph icon={weather?.icon || 'sun'} />
              <span>{shortCityLabel}</span>
              <span className="font-mono tabular-nums font-bold">
                {typeof weather?.tempC === 'number' && Number.isFinite(weather.tempC) ? `${weather.tempC}°` : '--'}
              </span>
              <span className="hidden lg:inline text-[11px] font-normal text-slate-500 dark:text-slate-400">
                {weather?.conditionHe ?? '--'}
              </span>
            </button>

            {cityPickerOpen && (
              <div
                onMouseLeave={() => setCityPickerOpen(false)}
                className="absolute right-0 top-7 z-50 w-52 rounded-2xl milk-glass-drawer border border-white/75 dark:border-emerald-200/20 p-1.5 shadow-2xl"
              >
                <div className="px-2.5 py-1.5 text-[10.5px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5 border-b border-slate-200/60 dark:border-emerald-900/50 mb-1">
                  <MapPin className="w-3 h-3 text-[#0f5e43] dark:text-emerald-400" />
                  <span>בחר עיר למזג אוויר וזמנים</span>
                </div>
                <div className="max-h-56 overflow-y-auto space-y-0.5">
                  {ISRAEL_CITIES.map((city) => {
                    const isSelected = selectedCity === city.name;
                    return (
                      <button
                        key={city.name}
                        type="button"
                        onClick={() => {
                          onChangeCity(city.name);
                          setCityPickerOpen(false);
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-xl text-right text-xs flex items-center justify-between transition-colors ${
                          isSelected
                            ? 'bg-[#0f5e43] text-white font-bold'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-emerald-500/10'
                        }`}
                      >
                        <span className="truncate">{city.name}</span>
                        <span
                          className={`text-[10px] ${
                            isSelected ? 'text-emerald-100' : 'text-slate-400'
                          }`}
                        >
                          {city.region.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RTL End (Left): Quick Portal Shortcuts + Compact "הכל ^" Mega-Menu Trigger */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenNews}
            className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 transition-colors whitespace-nowrap"
          >
            <Radio className="w-3 h-3 text-rose-500" />
            <span>מבזקים</span>
          </button>

          <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-600">
            ·
          </span>

          <button
            type="button"
            onClick={onOpenHoroscope}
            className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 dark:text-purple-300 hover:underline whitespace-nowrap"
          >
            <Sparkles className="w-3 h-3" />
            <span>הורוסקופ</span>
          </button>

          <span aria-hidden="true" className="hidden md:inline text-slate-300 dark:text-slate-600">
            ·
          </span>

          <button
            type="button"
            onClick={() => onOpenUtilities('shabbat')}
            className="hidden lg:inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:underline whitespace-nowrap"
          >
            <Compass className="w-3 h-3" />
            <span>חשוב לדעת</span>
          </button>

          <button
            type="button"
            onClick={onToggleMegaMenu}
            aria-expanded={megaMenuOpen}
            aria-controls="portal-mega-menu-drawer"
            className={`h-6 px-2.5 rounded-lg text-[11.5px] font-extrabold inline-flex items-center gap-1 transition-all whitespace-nowrap shrink-0 ${
              megaMenuOpen
                ? 'bg-[#0f5e43] text-white shadow-sm'
                : 'bg-white/80 dark:bg-[#112821]/85 border border-[#cfd9cb] dark:border-[#22463a] text-slate-900 dark:text-white hover:border-[#0f5e43] dark:hover:border-emerald-400'
            }`}
          >
            <span>הכל</span>
            {megaMenuOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
