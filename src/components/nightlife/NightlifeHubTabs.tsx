import { useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Clock,
  Copy,
  Disc3,
  Heart,
  MapPin,
  MessageCircle,
  Play,
  SendHorizontal,
  Shirt,
  Sparkles,
  Star,
  Users,
  Wine,
  X,
} from 'lucide-react';
import {
  NIGHTLIFE_DATING_EVENTS,
  NIGHTLIFE_DRINK_SPOTS,
  NIGHTLIFE_FASHION_GUIDES,
  NIGHTLIFE_FASHION_SCENES,
  NIGHTLIFE_GENRE_CHIPS,
  NIGHTLIFE_DJ_EVENTS,
  computeHappyHourStatus,
  matchesNightlifeCity,
  matchesNightlifeDay,
  type NightlifeDayFilter,
  type NightlifeFashionScene,
  type NightlifeGenreFilter,
} from '../../data/nightlifeHubData';
import { SYSTEM_SIMULATED_PROFILES_50 } from '../../data/systemProfiles50';
import type { PublicProfile } from '../../types/portal';
import { ResilientMedia, UserAvatar } from '../PortalLogo';

export interface NightlifeLocalComment {
  id: string;
  authorName: string;
  authorAvatar: string;
  text: string;
  createdAtMs: number;
}

export interface NightlifeInteractionHandlers {
  likesMap: Record<string, boolean>;
  savedMap: Record<string, boolean>;
  commentsMap: Record<string, NightlifeLocalComment[]>;
  currentUserName: string;
  currentUserAvatar: string;
  onToggleLike: (id: string) => void;
  onToggleSave: (id: string) => void;
  onAddComment: (id: string, text: string) => void;
}

function formatCommentTime(ms: number): string {
  const diffMin = Math.max(0, Math.round((Date.now() - ms) / 60_000));
  if (diffMin < 1) return 'עכשיו';
  if (diffMin < 60) return `לפני ${diffMin} דק׳`;
  const h = Math.floor(diffMin / 60);
  if (h < 24) return `לפני ${h} שע׳`;
  return `לפני ${Math.floor(h / 24)} ימים`;
}

export function NightlifeCardInteractions({
  itemId,
  baseLikes,
  seedComments = [],
  interactions,
  defaultExpanded = false,
  trailingSlot,
}: {
  itemId: string;
  baseLikes: number;
  seedComments?: Array<{ id: string; author: string; text: string; timeHe: string }>;
  interactions: NightlifeInteractionHandlers;
  defaultExpanded?: boolean;
  trailingSlot?: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [draft, setDraft] = useState('');

  const liked = Boolean(interactions.likesMap[itemId]);
  const saved = Boolean(interactions.savedMap[itemId]);
  const userComments = interactions.commentsMap[itemId] || [];
  const totalComments = seedComments.length + userComments.length;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean) return;
    interactions.onAddComment(itemId, clean.slice(0, 320));
    setDraft('');
    setExpanded(true);
  };

  return (
    <div className="border-t border-slate-200/80 dark:border-white/10 pt-2.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => interactions.onToggleLike(itemId)}
            aria-pressed={liked}
            className={`h-8 px-2.5 rounded-full inline-flex items-center gap-1 font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              liked
                ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.08]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
            <span className="font-mono tabular-nums">{baseLikes + (liked ? 1 : 0)}</span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="h-8 px-2.5 rounded-full inline-flex items-center gap-1 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.08] whitespace-nowrap transition-colors cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span className="font-mono tabular-nums">{totalComments}</span>
          </button>

          <button
            type="button"
            onClick={() => interactions.onToggleSave(itemId)}
            aria-pressed={saved}
            aria-label={saved ? 'נשמר' : 'שמור'}
            className={`h-8 px-2.5 rounded-full inline-flex items-center gap-1 font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              saved
                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.08]'
            }`}
          >
            {saved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{saved ? 'נשמר' : 'שמור'}</span>
          </button>
        </div>

        {trailingSlot}
      </div>

      {expanded && (
        <div className="space-y-2 pt-0.5">
          {seedComments.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl bg-slate-100 dark:bg-white/[0.06] px-3 py-2 text-xs text-start"
            >
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-slate-900 dark:text-white">{c.author}</span>
                <span className="text-[10.5px] text-slate-500 dark:text-slate-400">{c.timeHe}</span>
              </div>
              <p className="text-slate-700 dark:text-slate-200 mt-0.5 leading-relaxed">{c.text}</p>
            </div>
          ))}
          {userComments.map((c) => (
            <div key={c.id} className="flex items-start gap-2">
              <UserAvatar src={c.authorAvatar} name={c.authorName} size="xs" className="mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1 rounded-2xl bg-slate-100 dark:bg-white/[0.06] px-3 py-2 text-xs text-start">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-900 dark:text-white truncate">{c.authorName}</span>
                  <span className="text-[10.5px] text-slate-500 dark:text-slate-400 shrink-0">
                    {formatCommentTime(c.createdAtMs)}
                  </span>
                </div>
                <p className="text-slate-700 dark:text-slate-200 mt-0.5 leading-relaxed break-words">
                  {c.text}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Always-accessible inline pill comment composer */}
      <form onSubmit={submit} className="flex items-center gap-2">
        <UserAvatar
          src={interactions.currentUserAvatar}
          name={interactions.currentUserName}
          size="xs"
          className="shrink-0"
        />
        <div className="flex-1 min-w-0 h-9 rounded-full bg-slate-100 dark:bg-white/[0.07] ps-3.5 pe-1 flex items-center gap-1.5">
          <input
            type="text"
            value={draft}
            maxLength={320}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="כתוב תגובה או שאלה על המקום..."
            className="flex-1 min-w-0 bg-transparent text-xs text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="שלח תגובה"
            className="w-7 h-7 rounded-full theme-accent-btn disabled:bg-slate-300 dark:disabled:bg-white/15 disabled:text-slate-500 dark:disabled:text-slate-400 disabled:bg-none flex items-center justify-center shrink-0 cursor-pointer disabled:cursor-default"
          >
            <SendHorizontal className="w-3.5 h-3.5 rotate-180" />
          </button>
        </div>
      </form>
    </div>
  );
}

/* ── TAB 2: 🎧 DJ, היפ-הופ, R&B ורייבים ───────────────────────────────────── */
export function NightlifeMusicRavesTab({
  cityFilter,
  dayFilter,
  searchQuery,
  interactions,
  onPlayInDock,
}: {
  cityFilter: string;
  dayFilter: NightlifeDayFilter;
  searchQuery: string;
  interactions: NightlifeInteractionHandlers;
  onPlayInDock: (youtubeUrl: string, label: string) => void;
}) {
  const [genreFilter, setGenreFilter] = useState<NightlifeGenreFilter>('all');
  // Single-slot mutual exclusion: at most ONE inline YouTube DJ preview active at a time
  const [activePreviewId, setActivePreviewId] = useState<string | null>(null);

  const items = NIGHTLIFE_DJ_EVENTS.filter((item) => {
    if (genreFilter !== 'all' && item.genre !== genreFilter) return false;
    if (!matchesNightlifeCity(cityFilter, item.cityHe, item.countryHe)) return false;
    if (!matchesNightlifeDay(dayFilter, item.days)) return false;
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const hay = `${item.djName} ${item.eventTitleHe} ${item.venueHe} ${item.cityHe} ${item.genreLabelHe} ${item.lineupHe.join(' ')}`.toLowerCase();
      return hay.includes(q);
    }
    return true;
  });

  const displayItems = items.length > 0 ? items : NIGHTLIFE_DJ_EVENTS.filter((i) => genreFilter === 'all' || i.genre === genreFilter);
  const showingAllCitiesNotice = items.length === 0 && displayItems.length > 0;

  return (
    <section className="space-y-4" aria-label="DJ, היפ-הופ, R&B ורייבים">
      {/* iOS-inspired genre filter chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {NIGHTLIFE_GENRE_CHIPS.map((chip) => {
          const active = genreFilter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              aria-pressed={active}
              onClick={() => setGenreFilter(chip.id)}
              className={`h-9 px-3.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                active
                  ? 'theme-accent-btn border-transparent shadow-xs'
                  : 'bg-white dark:bg-[var(--portal-surface)] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-[var(--theme-accent)]/50'
              }`}
            >
              {chip.labelHe}
            </button>
          );
        })}
      </div>

      {showingAllCitiesNotice && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/50 px-3.5 py-2 text-xs font-medium text-amber-900 dark:text-amber-200">
          אין התאמה מדויקת לסינון העיר/יום — מוצגים הליינים החמים בז׳אנר שנבחר מכל הערים.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {displayItems.map((ev) => {
          const isPreviewPlaying = activePreviewId === ev.id;
          const ytUrl = `https://www.youtube.com/watch?v=${ev.youtubeId}`;
          return (
            <article
              key={ev.id}
              className="rounded-3xl bg-white dark:bg-[var(--portal-surface)] border border-slate-200/90 dark:border-white/10 shadow-[0_4px_20px_-8px_rgba(15,23,42,0.10)] overflow-hidden flex flex-col"
            >
              {/* True 16:9 Stage / Single-Slot Playable YouTube Preview */}
              <div className="relative aspect-video w-full bg-neutral-950 overflow-hidden">
                {isPreviewPlaying ? (
                  <>
                    <iframe
                      title={ev.youtubeTitleHe}
                      src={`https://www.youtube-nocookie.com/embed/${ev.youtubeId}?autoplay=1&rel=0`}
                      allow="autoplay; encrypted-media; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                    <button
                      type="button"
                      onClick={() => setActivePreviewId(null)}
                      aria-label="סגור תצוגה מקדימה"
                      className="absolute top-2.5 left-2.5 w-8 h-8 rounded-full bg-black/80 text-white flex items-center justify-center hover:bg-black cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <ResilientMedia
                      src={ev.imageUrl}
                      alt={ev.eventTitleHe}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent pointer-events-none" />
                    <span className="absolute top-3 start-3 px-2.5 py-1 rounded-full bg-black/80 text-white text-[11px] font-bold inline-flex items-center gap-1">
                      <Disc3 className="w-3 h-3 text-amber-300" />
                      <span>{ev.genreLabelHe}</span>
                    </span>
                    <span className="absolute top-3 end-3 px-2.5 py-1 rounded-full bg-black/80 text-amber-200 text-[11px] font-bold">
                      {ev.ageRange}
                    </span>

                    <button
                      type="button"
                      onClick={() => setActivePreviewId(ev.id)}
                      className="absolute inset-0 flex items-center justify-center group cursor-pointer"
                      aria-label={`נגן תצוגה מקדימה: ${ev.youtubeTitleHe}`}
                    >
                      <span className="w-12 h-12 rounded-full bg-black/75 text-white border border-white/30 flex items-center justify-center shadow-lg transition-transform group-hover:scale-105">
                        <Play className="w-5 h-5 fill-current ms-0.5" />
                      </span>
                    </button>

                    <div className="absolute bottom-2.5 inset-x-3 flex items-end justify-between gap-2 pointer-events-none">
                      <div className="min-w-0 text-white">
                        <div className="text-[11px] text-amber-300 font-bold truncate">{ev.djName}</div>
                        <div className="text-xs font-extrabold truncate">{ev.venueHe}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-black/80 text-white text-[10.5px] font-semibold whitespace-nowrap shrink-0">
                        {ev.priceHe}
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-2 text-start">
                  <div className="flex items-center gap-2 text-[11.5px] text-slate-600 dark:text-slate-300 font-medium flex-wrap">
                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      <MapPin className="w-3.5 h-3.5 text-[var(--theme-accent)]" />
                      {ev.cityHe}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      <Clock className="w-3.5 h-3.5 opacity-75" />
                      {ev.dateLabelHe} · {ev.hoursHe}
                    </span>
                  </div>

                  <h3 className="text-[15.5px] font-extrabold text-slate-950 dark:text-white leading-snug">
                    {ev.eventTitleHe}
                  </h3>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {ev.descriptionHe}
                  </p>

                  {/* Lineup Pills */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {ev.lineupHe.map((artist) => (
                      <span
                        key={artist}
                        className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.07] text-[11px] font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap"
                      >
                        {artist}
                      </span>
                    ))}
                  </div>
                </div>

                <NightlifeCardInteractions
                  itemId={ev.id}
                  baseLikes={ev.baseLikes}
                  seedComments={ev.seedComments}
                  interactions={interactions}
                  trailingSlot={
                    <button
                      type="button"
                      onClick={() => onPlayInDock(ytUrl, ev.youtubeTitleHe)}
                      className="h-8 px-3 rounded-full bg-slate-100 dark:bg-white/[0.08] hover:bg-slate-200 dark:hover:bg-white/[0.14] text-[11.5px] font-bold text-slate-800 dark:text-white inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>פתח בנגן</span>
                    </button>
                  }
                />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* ── TAB 3: 🍸 אלכוהול וקוקטיילים ───────────────────────────────────────── */
export function NightlifeDrinksTab({
  cityFilter,
  dayFilter,
  searchQuery,
  interactions,
}: {
  cityFilter: string;
  dayFilter: NightlifeDayFilter;
  searchQuery: string;
  interactions: NightlifeInteractionHandlers;
}) {
  const [kindFilter, setKindFilter] = useState<'all' | 'קוקטיילים' | 'בר יין' | 'בירת קראפט'>('all');

  const items = NIGHTLIFE_DRINK_SPOTS.filter((spot) => {
    if (kindFilter !== 'all' && spot.kindLabelHe !== kindFilter) return false;
    if (!matchesNightlifeCity(cityFilter, spot.cityHe, spot.countryHe)) return false;
    if (!matchesNightlifeDay(dayFilter, spot.days)) return false;
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const hay = `${spot.venueName} ${spot.cityHe} ${spot.kindLabelHe} ${spot.happyHourDealHe} ${spot.signatureDrinks.map((d) => d.nameHe).join(' ')}`.toLowerCase();
      return hay.includes(q);
    }
    return true;
  });

  const displayItems =
    items.length > 0
      ? items
      : NIGHTLIFE_DRINK_SPOTS.filter((s) => kindFilter === 'all' || s.kindLabelHe === kindFilter);

  return (
    <section className="space-y-4" aria-label="אלכוהול וקוקטיילים">
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {(['all', 'קוקטיילים', 'בר יין', 'בירת קראפט'] as const).map((kind) => {
          const active = kindFilter === kind;
          return (
            <button
              key={kind}
              type="button"
              aria-pressed={active}
              onClick={() => setKindFilter(kind)}
              className={`h-9 px-3.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                active
                  ? 'theme-accent-btn border-transparent shadow-xs'
                  : 'bg-white dark:bg-[var(--portal-surface)] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-[var(--theme-accent)]/50'
              }`}
            >
              {kind === 'all' ? 'כל הברים' : kind}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {displayItems.map((spot) => {
          const hh = computeHappyHourStatus(spot.happyHourStartHour, spot.happyHourEndHour);
          return (
            <article
              key={spot.id}
              className="rounded-3xl bg-white dark:bg-[var(--portal-surface)] border border-slate-200/90 dark:border-white/10 shadow-[0_4px_20px_-8px_rgba(15,23,42,0.10)] overflow-hidden flex flex-col"
            >
              <div className="relative h-44 bg-slate-900 overflow-hidden">
                <ResilientMedia
                  src={spot.imageUrl}
                  alt={spot.venueName}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent pointer-events-none" />
                <span className="absolute top-3 start-3 px-2.5 py-1 rounded-full bg-black/80 text-white text-[11px] font-bold inline-flex items-center gap-1">
                  <Wine className="w-3 h-3 text-amber-300" />
                  {spot.kindLabelHe}
                </span>
                <span className="absolute top-3 end-3 px-2 py-0.5 rounded-full bg-black/80 text-amber-200 text-[11px] font-bold inline-flex items-center gap-1">
                  <Star className="w-3 h-3 fill-current" />
                  {spot.rating.toFixed(1)}
                </span>
                <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap ${
                      hh.active
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white text-slate-900 dark:bg-slate-900 dark:text-amber-200'
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    {hh.labelHe}
                  </span>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-2.5 text-start">
                  <div>
                    <h3 className="text-[15.5px] font-extrabold text-slate-950 dark:text-white leading-snug">
                      {spot.venueName}
                    </h3>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[var(--theme-accent)] shrink-0" />
                      <span className="truncate">{spot.addressHe} · {spot.cityHe}</span>
                    </div>
                  </div>

                  {/* Happy Hour Deal Highlight */}
                  <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-700/40 px-3 py-2 text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span>Happy Hour: {spot.happyHourDealHe}</span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {spot.descriptionHe}
                  </p>

                  {/* Signature Drink Picks */}
                  <div className="space-y-1.5">
                    {spot.signatureDrinks.map((drink) => (
                      <div
                        key={drink.nameHe}
                        className="rounded-xl bg-slate-50 dark:bg-white/[0.05] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white truncate">
                            {drink.nameHe}
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                            {drink.noteHe}
                          </div>
                        </div>
                        <span className="font-mono font-bold text-amber-700 dark:text-amber-300 whitespace-nowrap shrink-0">
                          {drink.priceHe}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <NightlifeCardInteractions
                  itemId={spot.id}
                  baseLikes={spot.baseLikes}
                  interactions={interactions}
                />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* ── TAB 4: 💘 סצנת היכרויות ──────────────────────────────────────────────── */
export function NightlifeDatingSceneTab({
  cityFilter,
  dayFilter,
  interactions,
  currentUserName,
  onStartDirectChat,
  onOpenProfilePeek,
  onOpenDating,
  onNotify,
}: {
  cityFilter: string;
  dayFilter: NightlifeDayFilter;
  interactions: NightlifeInteractionHandlers;
  currentUserName: string;
  onStartDirectChat?: (targetUid: string, targetName: string, prompt?: string) => void;
  onOpenProfilePeek?: (profile: PublicProfile) => void;
  onOpenDating?: () => void;
  onNotify: (msg: string) => void;
}) {
  const [goingOutOptIn, setGoingOutOptIn] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('chatfxp_nightlife_dating_optin_v1') === '1';
    } catch {
      return false;
    }
  });
  const [copiedIcebreaker, setCopiedIcebreaker] = useState<string | null>(null);

  const toggleOptIn = () => {
    setGoingOutOptIn((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('chatfxp_nightlife_dating_optin_v1', next ? '1' : '0');
      } catch {
        // ignore
      }
      onNotify(
        next
          ? 'הסטטוס שלך עודכן: "יוצא/ת הלילה — פתוח/ה להכיר"!'
          : 'סטטוס היציאה הוסתר לעת עתה',
      );
      return next;
    });
  };

  const goingProfiles = SYSTEM_SIMULATED_PROFILES_50.slice(0, 6);
  const events = NIGHTLIFE_DATING_EVENTS.filter(
    (ev) =>
      matchesNightlifeCity(cityFilter, ev.cityHe, ev.countryHe) &&
      matchesNightlifeDay(dayFilter, ev.days),
  );
  const displayEvents = events.length > 0 ? events : NIGHTLIFE_DATING_EVENTS;

  const handleCopyIcebreaker = async (id: string, text: string) => {
    try {
      await navigator.clipboard?.writeText(text);
    } catch {
      // ignore
    }
    setCopiedIcebreaker(id);
    onNotify('משפט הפתיחה הועתק — אפשר לשלוח מיד בצ׳אט!');
    window.setTimeout(() => setCopiedIcebreaker(null), 1800);
  };

  return (
    <section className="space-y-4" aria-label="סצנת היכרויות ומינגלינג">
      {/* Opt-In Status Strip: "מי יוצא הלילה?" */}
      <div className="rounded-3xl bg-white dark:bg-[var(--portal-surface)] border border-slate-200/90 dark:border-white/10 p-4 sm:p-5 space-y-4 shadow-[0_4px_20px_-8px_rgba(15,23,42,0.08)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 text-start">
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-rose-500" />
              <span>מי יוצא הלילה ופתוח להכיר?</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              הצטרף בהסכמה מלאה כדי להופיע בסטטוס הערב ולעבור בקליק להיכרויות ב-chatfxp.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={toggleOptIn}
              aria-pressed={goingOutOptIn}
              className={`h-9 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                goingOutOptIn
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-white/[0.08] text-slate-800 dark:text-white hover:bg-slate-200 dark:hover:bg-white/[0.14]'
              }`}
            >
              {goingOutOptIn && <Check className="w-3.5 h-3.5" />}
              <span>{goingOutOptIn ? `אני בפנים (${currentUserName})` : 'אני יוצא/ת הלילה'}</span>
            </button>
            {onOpenDating && (
              <button
                type="button"
                onClick={onOpenDating}
                className="h-9 px-3.5 rounded-full theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Heart className="w-3.5 h-3.5 fill-current" />
                <span>פתח את מתחם ההיכרויות</span>
              </button>
            )}
          </div>
        </div>

        {/* Profiles Going Out Tonight */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {goingProfiles.map((prof) => (
            <div
              key={prof.uid}
              className="rounded-2xl bg-slate-50 dark:bg-white/[0.05] border border-slate-200/70 dark:border-white/10 p-3 flex items-center justify-between gap-2.5"
            >
              <button
                type="button"
                onClick={() => (onOpenProfilePeek ? onOpenProfilePeek(prof) : onOpenDating?.())}
                className="flex items-center gap-2.5 min-w-0 flex-1 text-start cursor-pointer"
              >
                <UserAvatar src={prof.avatarUrl} name={prof.displayName} size="sm" className="shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {prof.displayName}
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                    {prof.city || 'תל אביב'} · יוצא/ת הלילה
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (onStartDirectChat) {
                    onStartDirectChat(
                      prof.uid,
                      prof.displayName,
                      'היי! ראיתי שאת/ה יוצא/ת הלילה — איפה האווירה הכי שווה לדעתך?',
                    );
                  } else if (onOpenDating) {
                    onOpenDating();
                  }
                }}
                className="h-8 px-2.5 rounded-full bg-white dark:bg-white/10 border border-slate-200 dark:border-white/10 text-[11px] font-bold text-slate-800 dark:text-white hover:border-[var(--theme-accent)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                שלח שלום
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Singles-Friendly Bars & Mingling Events */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {displayEvents.map((ev) => (
          <article
            key={ev.id}
            className="rounded-3xl bg-white dark:bg-[var(--portal-surface)] border border-slate-200/90 dark:border-white/10 shadow-[0_4px_20px_-8px_rgba(15,23,42,0.10)] overflow-hidden flex flex-col"
          >
            <div className="relative h-40 bg-slate-900 overflow-hidden">
              <ResilientMedia src={ev.imageUrl} alt={ev.titleHe} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent pointer-events-none" />
              <span className="absolute top-3 start-3 px-2.5 py-1 rounded-full bg-rose-600 text-white text-[11px] font-bold">
                {ev.vibeBadgeHe}
              </span>
              <span className="absolute top-3 end-3 px-2.5 py-1 rounded-full bg-black/80 text-white text-[11px] font-bold">
                גילאי {ev.ageGroupHe}
              </span>
              <div className="absolute bottom-2.5 start-3 text-white text-xs font-bold">
                {ev.venueHe} · {ev.cityHe}
              </div>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div className="space-y-2 text-start">
                <div className="text-[11.5px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[var(--theme-accent)]" />
                  <span>{ev.scheduleHe}</span>
                </div>
                <h3 className="text-[15.5px] font-extrabold text-slate-950 dark:text-white leading-snug">
                  {ev.titleHe}
                </h3>

                {/* Quick Icebreaker Box */}
                <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/40 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 text-rose-900 dark:text-rose-200 font-medium leading-snug">
                    <span className="font-bold">פתיח מהיר: </span>
                    {ev.icebreakerHe}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyIcebreaker(ev.id, ev.icebreakerHe)}
                    aria-label="העתק משפט פתיחה"
                    className="h-7 w-7 rounded-full bg-white dark:bg-white/10 text-rose-600 dark:text-rose-300 inline-flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    {copiedIcebreaker === ev.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <NightlifeCardInteractions
                itemId={ev.id}
                baseLikes={ev.baseLikes}
                interactions={interactions}
              />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ── TAB 5: 👗 אופנה וקוד לבוש ──────────────────────────────────────────── */
export function NightlifeFashionTab({
  interactions,
}: {
  interactions: NightlifeInteractionHandlers;
}) {
  const [sceneFilter, setSceneFilter] = useState<NightlifeFashionScene>('all');

  const guides = NIGHTLIFE_FASHION_GUIDES.filter(
    (g) => sceneFilter === 'all' || g.scene === sceneFilter,
  );

  return (
    <section className="space-y-4" aria-label="אופנה וקוד לבוש">
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {NIGHTLIFE_FASHION_SCENES.map((chip) => {
          const active = sceneFilter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSceneFilter(chip.id)}
              className={`h-9 px-3.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                active
                  ? 'theme-accent-btn border-transparent shadow-xs'
                  : 'bg-white dark:bg-[var(--portal-surface)] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-[var(--theme-accent)]/50'
              }`}
            >
              {chip.labelHe}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {guides.map((guide) => (
          <article
            key={guide.id}
            className="rounded-3xl bg-white dark:bg-[var(--portal-surface)] border border-slate-200/90 dark:border-white/10 shadow-[0_4px_20px_-8px_rgba(15,23,42,0.10)] overflow-hidden flex flex-col"
          >
            <div className="relative h-44 bg-slate-900 overflow-hidden">
              <ResilientMedia src={guide.imageUrl} alt={guide.titleHe} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent pointer-events-none" />
              <span className="absolute top-3 start-3 px-2.5 py-1 rounded-full bg-black/80 text-white text-[11px] font-bold inline-flex items-center gap-1">
                <Shirt className="w-3 h-3 text-amber-300" />
                {guide.sceneLabelHe}
              </span>
              <div className="absolute bottom-2.5 start-3 end-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {guide.paletteHexes.map((hex) => (
                    <span
                      key={hex}
                      className="w-4 h-4 rounded-full border border-white/60 shadow-xs"
                      style={{ backgroundColor: hex }}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <span className="text-[10.5px] font-bold text-amber-200">פלטת העונה</span>
              </div>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div className="space-y-3 text-start">
                <div>
                  <h3 className="text-[15.5px] font-extrabold text-slate-950 dark:text-white leading-snug">
                    {guide.titleHe}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    {guide.subtitleHe}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.05] border border-slate-200/70 dark:border-white/10 px-3 py-2 text-xs text-slate-700 dark:text-slate-200">
                  <span className="font-bold text-slate-950 dark:text-white">מדיניות דלת: </span>
                  {guide.doorPolicyHe}
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="font-bold text-emerald-700 dark:text-emerald-300">מה עובד הכי טוב:</div>
                  <ul className="space-y-1 text-slate-700 dark:text-slate-200 list-disc ps-4">
                    {guide.wearHe.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1 text-xs">
                  <div className="font-bold text-rose-600 dark:text-rose-400">ממה כדאי להימנע:</div>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc ps-4">
                    {guide.avoidHe.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>

                <div className="text-[11.5px] text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/35 border border-amber-200/70 dark:border-amber-800/40 rounded-xl px-3 py-2 leading-relaxed">
                  {guide.tipHe}
                </div>
              </div>

              <NightlifeCardInteractions
                itemId={guide.id}
                baseLikes={guide.baseLikes}
                interactions={interactions}
              />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
