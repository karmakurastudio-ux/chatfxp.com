import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, Loader2, MapPin, Navigation, Search, X } from 'lucide-react';
import {
  ISRAEL_LOCATION_PRESETS,
  LOCATION_PRESETS,
  WORLD_LOCATION_PRESETS,
  searchGlobalLocationsHe,
  type LocationPreset,
} from '../services/locationService';

type RegionTab = 'all' | 'il' | 'asia' | 'europe' | 'americas' | 'other';

const REGION_TABS: readonly { id: RegionTab; label: string }[] = [
  { id: 'all', label: 'הכל' },
  { id: 'il', label: 'ישראל ויישובים' },
  { id: 'asia', label: 'אסיה וסין' },
  { id: 'europe', label: 'אירופה' },
  { id: 'americas', label: 'אמריקה' },
  { id: 'other', label: 'עולם' },
];

function matchesRegionTab(preset: LocationPreset, tab: RegionTab): boolean {
  if (tab === 'all') return true;
  if (tab === 'il') return !preset.isAbroad || preset.countryCode === 'IL';
  if (tab === 'asia') return preset.region.includes('אסיה');
  if (tab === 'europe') return preset.region.includes('אירופה');
  if (tab === 'americas') return preset.region.includes('אמריקה');
  return (
    Boolean(preset.isAbroad) &&
    !preset.region.includes('אסיה') &&
    !preset.region.includes('אירופה') &&
    !preset.region.includes('אמריקה')
  );
}

interface GlobalLocationPickerProps {
  value: string;
  onChange: (cityName: string, preset?: LocationPreset) => void;
  onRequestGps?: () => void;
  gpsBusy?: boolean;
  id?: string;
  placeholder?: string;
  compact?: boolean;
  className?: string;
  /** Render the search + list inline (great inside popovers) instead of a collapsible trigger */
  inline?: boolean;
}

export const GlobalLocationPicker: React.FC<GlobalLocationPickerProps> = ({
  value,
  onChange,
  onRequestGps,
  gpsBusy = false,
  id,
  placeholder = 'חפש עיר, יישוב בישראל או כל יעד בעולם (למשל: שנגחאי, סין, כפר סבא)...',
  compact = false,
  className = '',
  inline = false,
}) => {
  const [open, setOpen] = useState(inline);
  const [query, setQuery] = useState('');
  const [regionTab, setRegionTab] = useState<RegionTab>('all');
  const [remoteResults, setRemoteResults] = useState<LocationPreset[]>([]);
  const [searching, setSearching] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (inline || !open) return;
    const onDocDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [inline, open]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setRemoteResults([]);
      setSearching(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(() => {
      void searchGlobalLocationsHe(trimmed, { includeRemote: true })
        .then((list) => {
          if (!cancelled) setRemoteResults(list);
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const displayedList = useMemo(() => {
    const trimmed = query.trim();
    if (trimmed.length >= 2) {
      if (remoteResults.length > 0) return remoteResults;
      const q = trimmed.toLowerCase();
      return LOCATION_PRESETS.filter(
        (p) =>
          p.city.toLowerCase().includes(q) ||
          p.country.toLowerCase().includes(q) ||
          p.region.toLowerCase().includes(q) ||
          p.searchAliases?.some((a) => a.toLowerCase().includes(q)),
      );
    }
    const base =
      regionTab === 'il'
        ? ISRAEL_LOCATION_PRESETS
        : regionTab === 'all'
          ? LOCATION_PRESETS
          : WORLD_LOCATION_PRESETS.filter((p) => matchesRegionTab(p, regionTab));
    if (!trimmed) return base;
    const q = trimmed.toLowerCase();
    return base.filter(
      (p) =>
        p.city.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q) ||
        p.region.toLowerCase().includes(q) ||
        p.searchAliases?.some((a) => a.toLowerCase().includes(q)),
    );
  }, [query, regionTab, remoteResults]);

  const selectedMeta = useMemo(
    () => LOCATION_PRESETS.find((p) => p.city === value),
    [value],
  );

  const handlePick = (preset: LocationPreset) => {
    onChange(preset.city, preset);
    setQuery('');
    if (!inline) setOpen(false);
  };

  const handleCustomUse = () => {
    const clean = query.trim();
    if (!clean) return;
    onChange(clean);
    setQuery('');
    if (!inline) setOpen(false);
  };

  const panelBody = (
    <div className="space-y-2">
      {/* Search + GPS row */}
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && query.trim()) {
                e.preventDefault();
                if (displayedList.length > 0) {
                  handlePick(displayedList[0]);
                } else {
                  handleCustomUse();
                }
              }
            }}
            placeholder={placeholder}
            className="w-full h-9 pr-8 pl-7 rounded-xl bg-[#f8faf8] dark:bg-[#0d221c] border border-[#d6e2da] dark:border-[#1e3d32] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40"
          />
          {searching ? (
            <Loader2 className="w-3.5 h-3.5 text-slate-400 animate-spin absolute left-2.5 top-1/2 -translate-y-1/2" />
          ) : query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="נקה חיפוש"
              className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : null}
        </div>
        {onRequestGps && (
          <button
            type="button"
            disabled={gpsBusy}
            onClick={() => {
              onRequestGps();
              if (!inline) setOpen(false);
            }}
            title="זהה מיקום אוטומטי מכל מקום בעולם (GPS)"
            className="h-9 px-2.5 rounded-xl bg-slate-100 dark:bg-[#132d25] hover:bg-slate-200/80 dark:hover:bg-[#193b31] border border-slate-200/80 dark:border-[#244c3f] text-[11px] font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1 shrink-0 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" style={{ color: 'var(--theme-accent-text)' }} />
            <span>{gpsBusy ? 'מאתר...' : 'אוטומטי'}</span>
          </button>
        )}
      </div>

      {/* Region Tabs (hidden while actively searching) */}
      {!query.trim() && (
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
          {REGION_TABS.map((tab) => {
            const active = regionTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRegionTab(tab.id)}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'theme-accent-btn'
                    : 'bg-slate-100/90 dark:bg-[#10261f] text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#18382e]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Results list */}
      <div className="max-h-48 overflow-y-auto overscroll-contain space-y-0.5 pl-0.5">
        {displayedList.map((preset) => {
          const isSelected = preset.city === value;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handlePick(preset)}
              className={`w-full px-2.5 py-1.5 rounded-xl text-right text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                isSelected
                  ? 'theme-accent-btn font-bold'
                  : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#143027]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                {preset.isAbroad ? (
                  <Globe className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-white/90' : 'text-sky-500'}`} />
                ) : (
                  <MapPin className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-white/90' : 'text-emerald-600 dark:text-emerald-400'}`} />
                )}
                <span className="truncate font-semibold">{preset.city}</span>
              </span>
              <span className="inline-flex items-center gap-1 shrink-0">
                <span
                  className={`text-[10.5px] truncate max-w-[110px] ${
                    isSelected ? 'text-white/85' : 'text-slate-400 dark:text-slate-400'
                  }`}
                >
                  {preset.isAbroad ? preset.country : preset.region.split(' ')[0]}
                </span>
                {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
              </span>
            </button>
          );
        })}

        {query.trim().length >= 2 && (
          <button
            type="button"
            onClick={handleCustomUse}
            className="w-full px-2.5 py-2 rounded-xl text-right text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100/80 dark:bg-[#122b23] hover:bg-slate-200/80 dark:hover:bg-[#193b31] flex items-center justify-between gap-2 transition-colors cursor-pointer"
          >
            <span className="truncate">השתמש במיקום חופשי: &quot;{query.trim()}&quot;</span>
            <Globe className="w-3.5 h-3.5 shrink-0 opacity-75" />
          </button>
        )}

        {displayedList.length === 0 && !searching && query.trim().length < 2 && (
          <div className="px-3 py-4 text-center text-[11px] text-slate-400">
            הקלד לפחות 2 תווים לחיפוש כל עיר או יישוב בעולם בעברית או באנגלית
          </div>
        )}
      </div>
    </div>
  );

  if (inline) {
    return (
      <div dir="rtl" className={className}>
        {panelBody}
      </div>
    );
  }

  return (
    <div ref={containerRef} dir="rtl" className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => {
            const next = !v;
            if (next) {
              window.setTimeout(() => inputRef.current?.focus(), 40);
            }
            return next;
          });
        }}
        className={`w-full ${
          compact ? 'h-9 px-2.5 text-xs' : 'h-10 px-3 text-sm'
        } rounded-xl bg-[#f8faf8] dark:bg-[#0d221c] border border-[#d6e2da] dark:border-[#1e3d32] text-slate-950 dark:text-white flex items-center justify-between gap-2 hover:border-[var(--theme-accent)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40 transition-colors cursor-pointer`}
      >
        <span className="inline-flex items-center gap-2 min-w-0 truncate">
          {selectedMeta?.isAbroad ? (
            <Globe className="w-4 h-4 shrink-0 text-sky-500" />
          ) : (
            <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-accent-text)' }} />
          )}
          <span className="truncate font-semibold">{value || 'בחר מיקום (ישראל או חו״ל)'}</span>
          {selectedMeta && (
            <span className="text-[11px] text-slate-400 truncate">
              · {selectedMeta.isAbroad ? selectedMeta.country : selectedMeta.region}
            </span>
          )}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="mt-1.5 w-full rounded-2xl bg-white dark:bg-[#081712] border border-[#d6e2da] dark:border-[#214539] shadow-xl p-2.5 z-50">
          {panelBody}
        </div>
      )}
    </div>
  );
};
