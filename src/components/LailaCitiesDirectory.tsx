import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  LAILA_CITIES_SNAPSHOT,
  type LailaCitiesPayload,
  type LailaCityEntry,
  type LailaVenueEntry,
} from '../data/lailaCitiesSnapshot';

interface LailaCitiesDirectoryProps {
  onPickVenueForPhoto?: (venue: { name: string; cityHe: string; categoryHe: string }) => void;
}

export function LailaCitiesDirectory({ onPickVenueForPhoto }: LailaCitiesDirectoryProps) {
  const [data, setData] = useState<LailaCitiesPayload>(LAILA_CITIES_SNAPSHOT);
  const [syncing, setSyncing] = useState(false);
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [citySearch, setCitySearch] = useState('');
  const [showAllInRegion, setShowAllInRegion] = useState(false);

  // Selected city live venues inspector
  const [selectedCity, setSelectedCity] = useState<LailaCityEntry | null>(null);
  const [cityVenues, setCityVenues] = useState<LailaVenueEntry[]>([]);
  const [venuesLoading, setVenuesLoading] = useState(false);
  const [venuesError, setVenuesError] = useState('');
  const [venueSearch, setVenueSearch] = useState('');

  const syncLiveCities = async () => {
    setSyncing(true);
    try {
      const res = await fetch('/api/nightlife/laila-cities');
      if (!res.ok) return;
      const json = (await res.json()) as LailaCitiesPayload & { ok?: boolean };
      if (json.ok && Array.isArray(json.regions) && json.regions.length > 0) {
        setData(json);
      }
    } catch {
      // Keep ingested snapshot gracefully
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    void syncLiveCities();
  }, []);

  const handleOpenCity = async (city: LailaCityEntry) => {
    setSelectedCity(city);
    setCityVenues([]);
    setVenuesError('');
    setVenueSearch('');
    setVenuesLoading(true);
    try {
      const res = await fetch(`/api/nightlife/laila-city/${encodeURIComponent(city.slug)}`);
      if (!res.ok) {
        setVenuesError('לא הצלחנו למשוך כרגע את רשימת המקומות החיה לעיר זו.');
        return;
      }
      const json = (await res.json()) as { ok?: boolean; venues?: LailaVenueEntry[] };
      if (json.ok && Array.isArray(json.venues)) {
        setCityVenues(json.venues);
      } else {
        setVenuesError('לא נמצאו מקומות פתוחים בעיר זו כרגע.');
      }
    } catch {
      setVenuesError('שגיאת רשת במשיכת נתוני המקומות.');
    } finally {
      setVenuesLoading(false);
    }
  };

  const visibleCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    const list: LailaCityEntry[] = [];
    for (const region of data.regions) {
      if (regionFilter !== 'all' && region.id !== regionFilter) continue;
      for (const c of region.cities) {
        if (
          q &&
          !c.nameHe.toLowerCase().includes(q) &&
          !c.slug.toLowerCase().includes(q) &&
          !c.regionNameHe.toLowerCase().includes(q)
        ) {
          continue;
        }
        list.push(c);
      }
    }
    return list;
  }, [data.regions, regionFilter, citySearch]);

  const displayedCities = useMemo(() => {
    if (showAllInRegion || citySearch.trim()) return visibleCities;
    return visibleCities.slice(0, 24);
  }, [visibleCities, showAllInRegion, citySearch]);

  const filteredVenues = useMemo(() => {
    const q = venueSearch.trim().toLowerCase();
    if (!q) return cityVenues;
    return cityVenues.filter(
      (v) =>
        v.nameHe.toLowerCase().includes(q) ||
        v.categoryHe.toLowerCase().includes(q) ||
        v.addressHe.toLowerCase().includes(q),
    );
  }, [cityVenues, venueSearch]);

  return (
    <section className="rounded-2xl bg-slate-950 text-white border border-slate-800 p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-fuchsia-400 font-medium">
            <Building2 className="w-3.5 h-3.5" />
            <span>מדריך חיי הלילה לפי ערים בישראל</span>
            <span>·</span>
            <a
              href="https://laila-nightlife.com/cities"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-fuchsia-300 inline-flex items-center gap-1"
              dir="ltr"
            >
              laila-nightlife.com/cities
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-white">
            {data.totalCities} ערים · {data.totalVenues.toLocaleString('he-IL')} מקומות בילוי ·{' '}
            {data.totalEvents.toLocaleString('he-IL')} אירועים ומסיבות
          </h2>
        </div>

        <button
          type="button"
          onClick={() => void syncLiveCities()}
          disabled={syncing}
          className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 inline-flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-fuchsia-400' : ''}`} />
          <span>{syncing ? 'מסנכרן...' : data.live ? 'מחובר חי · רענן' : 'רענן נתונים חיים'}</span>
        </button>
      </div>

      {/* Region Tabs + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setRegionFilter('all');
              setShowAllInRegion(false);
            }}
            className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors ${
              regionFilter === 'all'
                ? 'bg-fuchsia-600 text-white font-semibold'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
            }`}
          >
            כל הארץ ({data.totalCities})
          </button>
          {data.regions.map((reg) => (
            <button
              key={reg.id}
              type="button"
              onClick={() => {
                setRegionFilter(reg.id);
                setShowAllInRegion(false);
              }}
              className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors ${
                regionFilter === reg.id
                  ? 'bg-fuchsia-600 text-white font-semibold'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
              }`}
            >
              {reg.nameHe} ({reg.citiesCount})
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={citySearch}
            onChange={(e) => setCitySearch(e.target.value)}
            placeholder="חפש עיר מבין 152 ערים..."
            className="w-full h-8 pr-8 pl-3 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:border-fuchsia-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Cities Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
        {displayedCities.map((city) => {
          const isSelected = selectedCity?.slug === city.slug;
          return (
            <button
              key={city.slug}
              type="button"
              onClick={() => void handleOpenCity(city)}
              className={`text-right p-3 rounded-xl border transition-all ${
                isSelected
                  ? 'bg-fuchsia-950/60 border-fuchsia-500 shadow-[0_0_16px_rgba(217,70,239,0.2)]'
                  : 'bg-slate-900/80 border-slate-800 hover:border-fuchsia-500/60 hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-sm font-bold text-white truncate">{city.nameHe}</span>
                <MapPin className="w-3.5 h-3.5 text-fuchsia-400 shrink-0" />
              </div>
              <div className="text-[11px] text-slate-400 mt-1 truncate">
                {city.venuesCount === 1 ? 'מקום אחד' : `${city.venuesCount} מקומות`}
                {city.eventsCount > 0 ? ` · ${city.eventsCount} אירועים` : ''}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5 truncate">{city.regionNameHe}</div>
            </button>
          );
        })}
      </div>

      {visibleCities.length > 24 && !citySearch.trim() && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setShowAllInRegion((v) => !v)}
            className="h-8 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 font-medium"
          >
            {showAllInRegion
              ? 'הצג פחות ערים'
              : `הצג את כל ${visibleCities.length} הערים באזור זה`}
          </button>
        </div>
      )}

      {/* Selected City Live Venues Inspector */}
      {selectedCity && (
        <div className="mt-2 rounded-xl bg-slate-900 border border-fuchsia-500/40 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
            <div>
              <div className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-fuchsia-400" />
                <span>מקומות בילוי ב{selectedCity.nameHe}</span>
                <span className="text-xs font-normal text-slate-400">
                  ({selectedCity.venuesCount} מקומות
                  {selectedCity.eventsCount > 0 ? ` · ${selectedCity.eventsCount} אירועים` : ''})
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] text-slate-400">
                <a
                  href={selectedCity.venuesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-fuchsia-300 hover:underline inline-flex items-center gap-1"
                >
                  כל המקומות ב-Laila
                  <ExternalLink className="w-3 h-3" />
                </a>
                {selectedCity.eventsUrl && (
                  <a
                    href={selectedCity.eventsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cyan-300 hover:underline inline-flex items-center gap-1"
                  >
                    {selectedCity.eventsCount} מסיבות ואירועים קרובים
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {cityVenues.length > 6 && (
                <input
                  type="text"
                  value={venueSearch}
                  onChange={(e) => setVenueSearch(e.target.value)}
                  placeholder="סנן מקום או סגנון..."
                  className="h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 w-40"
                />
              )}
              <button
                type="button"
                onClick={() => setSelectedCity(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                aria-label="סגור פירוט עיר"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {venuesLoading ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-300">
              <Loader2 className="w-4 h-4 animate-spin text-fuchsia-400" />
              <span>מושך מקומות בילוי ושעות פתיחה מ-{selectedCity.nameHe}...</span>
            </div>
          ) : venuesError ? (
            <div className="py-4 text-xs text-rose-300 text-center">{venuesError}</div>
          ) : filteredVenues.length === 0 ? (
            <div className="py-4 text-xs text-slate-400 text-center">
              לא נמצאו מקומות תואמים לחיפוש.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pl-1">
              {filteredVenues.map((venue) => (
                <div
                  key={venue.slug}
                  className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 hover:border-slate-700 flex items-start gap-3"
                >
                  {venue.logoUrl ? (
                    <img
                      src={venue.logoUrl}
                      alt={venue.nameHe}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-lg object-cover bg-slate-900 border border-slate-800 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-fuchsia-400 shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                  )}

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="text-xs font-bold text-white truncate flex items-center gap-1">
                        <span className="truncate">{venue.nameHe}</span>
                        {venue.verified && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        )}
                      </div>
                      <a
                        href={venue.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="פתח ב-Laila"
                        className="text-slate-400 hover:text-fuchsia-300 shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-fuchsia-300 font-medium">{venue.categoryHe}</span>
                      {venue.hoursHe && (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <Clock className="w-3 h-3" />
                          {venue.hoursHe}
                        </span>
                      )}
                    </div>

                    {venue.addressHe && (
                      <div className="text-[11px] text-slate-400 truncate">{venue.addressHe}</div>
                    )}

                    {onPickVenueForPhoto && (
                      <button
                        type="button"
                        onClick={() =>
                          onPickVenueForPhoto({
                            name: venue.nameHe,
                            cityHe: selectedCity.nameHe,
                            categoryHe: venue.categoryHe,
                          })
                        }
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-fuchsia-300 hover:text-fuchsia-200"
                      >
                        <Camera className="w-3 h-3" />
                        העלה גלריית צילום ממקום זה
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
