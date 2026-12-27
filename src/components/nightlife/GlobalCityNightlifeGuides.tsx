import { Suspense, useEffect, useMemo, useState } from 'react';
import { lazyWithRetry } from '../../utils/lazyWithRetry';
import {
  Building2,
  Check,
  Clock,
  Compass,
  Globe,
  MapPin,
  Search,
  Users,
  Wine,
} from 'lucide-react';
import {
  GLOBAL_NIGHTLIFE_CITY_GUIDES,
  findCityGuideByName,
  getCityLocalNightStatus,
  type CityNightlifeVenue,
  type GlobalNightlifeCityGuide,
  type NightlifeRegionGroup,
} from '../../data/globalNightlifeGuides';
import { useLocationContext } from '../../contexts/LocationContext';

const LailaCitiesDirectory = lazyWithRetry(
  () => import('../LailaCitiesDirectory').then((m) => ({ default: m.LailaCitiesDirectory })),
  'laila-cities-directory',
);

const CHECKINS_STORAGE_KEY = 'chatfxp_nightlife_checkins_v1';

const REGION_FILTERS: readonly { id: 'all' | NightlifeRegionGroup; label: string }[] = [
  { id: 'all', label: 'הכל (ישראל והעולם)' },
  { id: 'israel', label: 'ישראל' },
  { id: 'asia', label: 'אסיה וסין' },
  { id: 'europe', label: 'אירופה' },
  { id: 'americas', label: 'אמריקה' },
  { id: 'middle_east', label: 'המזרח התיכון' },
  { id: 'oceania', label: 'אוקיאניה' },
];

interface GlobalCityNightlifeGuidesProps {
  initialCityName?: string;
  activeCheckedInVenue?: string;
  onCheckInVenue: (venue: CityNightlifeVenue, guide: GlobalNightlifeCityGuide) => void;
  onPickVenueForPhoto?: (venue: { name: string; cityHe: string; categoryHe: string }) => void;
}

export default function GlobalCityNightlifeGuides({
  initialCityName,
  activeCheckedInVenue,
  onCheckInVenue,
  onPickVenueForPhoto,
}: GlobalCityNightlifeGuidesProps) {
  const { location } = useLocationContext();
  const [regionFilter, setRegionFilter] = useState<'all' | NightlifeRegionGroup>('all');
  const [query, setQuery] = useState('');
  const [showLailaDirectory, setShowLailaDirectory] = useState(false);
  const [checkedInIds, setCheckedInIds] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = window.localStorage.getItem(CHECKINS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  const preferredGuide = useMemo(() => {
    const targetName = initialCityName || location.displayLabel || location.city || '';
    return findCityGuideByName(targetName) || GLOBAL_NIGHTLIFE_CITY_GUIDES[0];
  }, [initialCityName, location.displayLabel, location.city]);

  const [selectedGuideId, setSelectedGuideId] = useState<string>(preferredGuide.id);

  useEffect(() => {
    if (initialCityName) {
      const found = findCityGuideByName(initialCityName);
      if (found) setSelectedGuideId(found.id);
    }
  }, [initialCityName]);

  const filteredGuides = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOBAL_NIGHTLIFE_CITY_GUIDES.filter((g) => {
      if (regionFilter !== 'all' && g.regionGroup !== regionFilter) return false;
      if (!q) return true;
      const hay = `${g.cityHe} ${g.countryHe} ${g.headlineHe} ${g.districtsHe.join(' ')} ${g.venues
        .map((v) => `${v.nameHe} ${v.districtHe}`)
        .join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [regionFilter, query]);

  const activeGuide = useMemo(() => {
    return (
      filteredGuides.find((g) => g.id === selectedGuideId) ||
      filteredGuides[0] ||
      GLOBAL_NIGHTLIFE_CITY_GUIDES[0]
    );
  }, [filteredGuides, selectedGuideId]);

  const localStatus = useMemo(
    () => getCityLocalNightStatus(activeGuide.timeZone),
    [activeGuide.timeZone],
  );

  const handleCheckIn = (venue: CityNightlifeVenue) => {
    setCheckedInIds((prev) => {
      const next = { ...prev, [venue.id]: true };
      try {
        window.localStorage.setItem(CHECKINS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    onCheckInVenue(venue, activeGuide);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Top Filter & Global City Search Row */}
      <div className="rounded-2xl bg-white/95 dark:bg-[#0a1b16]/95 border border-slate-200/85 dark:border-[#1c392f] p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              מדריכי חיי לילה וצ׳ק-אין חי — ישראל והעולם
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              שכונות בילוי, טיפים לדוברי עברית, שעה מקומית חיה וצ׳ק-אין בלחיצה אחת
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="חפש עיר, שכונה או בר (למשל: שנגחאי, ברלין, רוטשילד)..."
              className="w-full h-10 pr-9 pl-3 rounded-xl bg-slate-50 dark:bg-[#0f261f] border border-slate-200 dark:border-[#1f3e34] text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40"
            />
          </div>
        </div>

        {/* Region Segmented Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {REGION_FILTERS.map((r) => {
            const active = regionFilter === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setRegionFilter(r.id)}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'theme-accent-btn'
                    : 'bg-slate-100 dark:bg-[#112821] text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-[#18372e]'
                }`}
              >
                {r.label}
              </button>
            );
          })}
        </div>

        {/* City Selector Strip */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
          {filteredGuides.map((guide) => {
            const active = guide.id === activeGuide.id;
            return (
              <button
                key={guide.id}
                type="button"
                onClick={() => setSelectedGuideId(guide.id)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                  active
                    ? 'theme-accent-btn border-transparent'
                    : 'bg-white dark:bg-[#0e221c] border-slate-200 dark:border-[#1f3d33] text-slate-800 dark:text-slate-100 hover:border-[var(--theme-accent)]/50'
                }`}
              >
                {guide.countryCode === 'IL' ? (
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Globe className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{guide.cityHe}</span>
                <span className={`text-[11px] font-normal ${active ? 'text-white/85' : 'text-slate-400'}`}>
                  {guide.countryHe}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected City Guide Spotlight + Venues Check-In Grid */}
      <section className="rounded-2xl overflow-hidden bg-white dark:bg-[#0a1b16] border border-slate-200/85 dark:border-[#1c392f] shadow-sm">
        {/* City Banner Header */}
        <div
          className="p-5 sm:p-6 text-white space-y-3"
          style={{
            backgroundImage: `linear-gradient(125deg, ${activeGuide.accentFrom}, ${activeGuide.accentTo})`,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/85">
            <div className="flex items-center gap-2 font-semibold">
              <span>{activeGuide.countryHe}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Clock className="w-3.5 h-3.5" />
                {localStatus.localTime}
              </span>
              <span aria-hidden="true">·</span>
              <span>{localStatus.phaseHe}</span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-white/90 font-semibold">
              <Wine className="w-3.5 h-3.5" />
              <span>דרינק מקומי: {activeGuide.signatureDrinkHe}</span>
            </span>
          </div>

          <div className="space-y-1.5 max-w-3xl">
            <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-balance">
              מדריך חיי הלילה של {activeGuide.cityHe}
            </h3>
            <p className="text-sm text-white/90 leading-relaxed">{activeGuide.headlineHe}</p>
          </div>

          <div className="pt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/85">
            <span className="font-bold text-white">אזורי בילוי מרכזיים:</span>
            <span>{activeGuide.districtsHe.join(' · ')}</span>
          </div>
        </div>

        {/* Hebrew Insider Tip Strip */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-[#0d221c] border-b border-slate-200/75 dark:border-[#1a352c] flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200">
          <Compass className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--theme-accent-text)' }} />
          <p className="leading-relaxed">
            <strong className="text-slate-950 dark:text-white">טיפ לישראלים ב-{activeGuide.cityHe}:</strong>{' '}
            {activeGuide.hebrewInsiderTipHe}
          </p>
        </div>

        {/* Venues Grid with One-Tap Live Check-In */}
        <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeGuide.venues.map((venue) => {
            const isCheckedIn =
              Boolean(checkedInIds[venue.id]) || activeCheckedInVenue === venue.nameHe;
            const totalCheckIns = venue.baseCheckIns + (checkedInIds[venue.id] ? 1 : 0);

            return (
              <div
                key={venue.id}
                className={`rounded-2xl p-4 border flex flex-col justify-between gap-3.5 transition-colors ${
                  isCheckedIn
                    ? 'bg-emerald-50/40 dark:bg-[#0f2921] border-[var(--theme-accent)]/50'
                    : 'bg-slate-50/70 dark:bg-[#0d201a] border-slate-200/80 dark:border-[#1c382f]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-[15px] font-bold text-slate-950 dark:text-white">
                        {venue.nameHe}
                      </h4>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {venue.typeHe} · {venue.districtHe}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums font-bold text-slate-600 dark:text-slate-300 shrink-0">
                      <Users className="w-3.5 h-3.5" />
                      {totalCheckIns}
                    </span>
                  </div>

                  <div className="text-xs text-slate-700 dark:text-slate-200 space-y-1">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">וייב:</span>{' '}
                      {venue.vibeHe} · <span className="font-mono tabular-nums">{venue.peakHoursHe}</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{venue.tipHe}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-200/60 dark:border-[#1a342c]">
                  <button
                    type="button"
                    onClick={() => handleCheckIn(venue)}
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap active:scale-[0.98] transition-all cursor-pointer ${
                      isCheckedIn
                        ? 'theme-accent-btn'
                        : 'bg-white dark:bg-[#132c24] border border-slate-300/80 dark:border-[#244c3f] text-slate-900 dark:text-white hover:border-[var(--theme-accent)]'
                    }`}
                  >
                    {isCheckedIn ? <Check className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
                    <span>{isCheckedIn ? 'עשית צ׳ק-אין כאן' : 'עשה צ׳ק-אין הערב'}</span>
                  </button>

                  {onPickVenueForPhoto && (
                    <button
                      type="button"
                      onClick={() =>
                        onPickVenueForPhoto({
                          name: venue.nameHe,
                          cityHe: activeGuide.cityHe,
                          categoryHe: venue.typeHe,
                        })
                      }
                      className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-[#18372e] transition-colors cursor-pointer"
                    >
                      שתף תמונה מהמקום
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* On-Demand Israel Full Cities Directory (Lazy-loaded only when expanded!) */}
      <div className="rounded-2xl bg-white/95 dark:bg-[#0a1b16]/95 border border-slate-200/85 dark:border-[#1c392f] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 shrink-0" style={{ color: 'var(--theme-accent-text)' }} />
            <div>
              <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                אינדקס כל הערים והיישובים בישראל (Laila)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                נטען בלחיצה לשמירה על מהירות הדף — מאות מקומות בילוי לפי עיר בישראל
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowLailaDirectory((v) => !v)}
            className="min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-[#132c24] hover:bg-slate-200/80 dark:hover:bg-[#1b3c32] text-xs font-bold text-slate-900 dark:text-white whitespace-nowrap transition-colors cursor-pointer"
          >
            {showLailaDirectory ? 'הסתר אינדקס מלא' : 'פתח אינדקס ערים בישראל'}
          </button>
        </div>

        {showLailaDirectory && (
          <Suspense
            fallback={
              <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                טוען את אינדקס הערים בישראל...
              </div>
            }
          >
            <LailaCitiesDirectory onPickVenueForPhoto={onPickVenueForPhoto} />
          </Suspense>
        )}
      </div>
    </div>
  );
}
