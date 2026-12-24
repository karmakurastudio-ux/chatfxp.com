import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flame,
  Gift,
  HelpCircle,
  MapPin,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import type { SemanticMatchResult } from '../config/affiliates';
import {
  fetchDailyPulse,
  getFallbackDailyPulse,
  type DailyPulseSnapshot,
} from '../lib/portalPulseAndDrops';
import { SUBSITES, type PortalPost, type SubsiteId } from '../types/portal';

interface DailyDigestStreakCardProps {
  displayName?: string;
  detectedCity: string;
  streakDays: number;
  karmaPoints: number;
  claimedToday: boolean;
  justCelebrated?: boolean;
  posts: PortalPost[];
  digestOffer?: SemanticMatchResult | null;
  isDigestChipDismissed?: boolean;
  onDismissDigestChip?: (offerId?: string) => void;
  onClickAffiliateOffer?: (offerId: string, cooldownHours: number) => void;
  onClaimDailyStreak: () => boolean;
  onOpenPost: (post: PortalPost) => void;
  onSelectSubsite: (subsite: SubsiteId) => void;
}

const STREAK_MILESTONES = [
  { days: 3, labelHe: 'מתמיד 3 ימים', bonusHe: '+15 קארמה' },
  { days: 7, labelHe: 'שבוע שלם', bonusHe: 'תג להבה' },
  { days: 14, labelHe: 'מוביל קהילה', bonusHe: 'עדיפות בדיונים' },
  { days: 30, labelHe: 'אלוף chatfxp', bonusHe: 'כתר קהילתי' },
] as const;

export function DailyDigestStreakCard({
  displayName,
  detectedCity,
  streakDays,
  karmaPoints,
  claimedToday,
  justCelebrated = false,
  posts,
  digestOffer = null,
  isDigestChipDismissed = false,
  onDismissDigestChip,
  onClickAffiliateOffer,
  onClaimDailyStreak,
  onOpenPost,
  onSelectSubsite,
}: DailyDigestStreakCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [dailyPulse, setDailyPulse] = useState<DailyPulseSnapshot>(() => getFallbackDailyPulse());

  useEffect(() => {
    let active = true;
    void fetchDailyPulse().then((snapshot) => {
      if (active) setDailyPulse(snapshot);
    });
    return () => {
      active = false;
    };
  }, []);

  const nextMilestone = useMemo(
    () => STREAK_MILESTONES.find((m) => streakDays < m.days) || STREAK_MILESTONES[STREAK_MILESTONES.length - 1],
    [streakDays],
  );
  const progressPct = Math.min(100, Math.round((streakDays / nextMilestone.days) * 100));

  const digestPicks = useMemo(() => {
    if (posts.length === 0) return [];
    const picks: Array<{ key: string; tagHe: string; icon: 'hot' | 'city' | 'anon'; post: PortalPost }> = [];
    const usedIds = new Set<string>();

    // 1. Top trending community post
    const hottest = [...posts].sort(
      (a, b) => (b.likesCount || 0) + (b.commentsCount || 0) * 2 - ((a.likesCount || 0) + (a.commentsCount || 0) * 2),
    )[0];
    if (hottest) {
      usedIds.add(hottest.id);
      picks.push({ key: 'hot', tagHe: 'הכי חם היום', icon: 'hot', post: hottest });
    }

    // 2. Local city or fresh RSS spark
    const localOrRss = posts.find(
      (p) => !usedIds.has(p.id) && (p.city === detectedCity || p.source === 'rss_localized'),
    );
    if (localOrRss) {
      usedIds.add(localOrRss.id);
      picks.push({
        key: 'city',
        tagHe: localOrRss.city === detectedCity ? `קרוב ל${detectedCity}` : 'דיון חדשות חי',
        icon: 'city',
        post: localOrRss,
      });
    }

    // 3. Anonymous dilemma / confession needing community advice
    const anonPick = posts.find(
      (p) => !usedIds.has(p.id) && (p.isAnonymous || p.subsite === 'ask' || p.subsite === 'proud'),
    );
    if (anonPick) {
      usedIds.add(anonPick.id);
      picks.push({ key: 'anon', tagHe: 'דילמה שמחכה לעצה', icon: 'anon', post: anonPick });
    }

    // Fill to 3 if needed
    for (const p of posts) {
      if (picks.length >= 3) break;
      if (usedIds.has(p.id)) continue;
      usedIds.add(p.id);
      const subLabel = SUBSITES.find((s) => s.id === p.subsite)?.shortLabelHe || 'קהילה';
      picks.push({ key: p.id, tagHe: subLabel, icon: 'hot', post: p });
    }

    return picks;
  }, [posts, detectedCity]);

  const greetingHe = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return 'בוקר טוב';
    if (hr < 17) return 'צהריים טובים';
    if (hr < 21) return 'ערב טוב';
    return 'לילה טוב';
  }, []);

  return (
    <section className="rounded-2xl bg-white/92 dark:bg-[#0d1e19]/92 backdrop-blur-md border border-[#dde5dc] dark:border-[#1c352c] shadow-xs overflow-hidden">
      {/* Compact Top Bar: Daily Greeting + Streak Counter + Daily Reward Claim */}
      <div className="px-3.5 py-3 sm:px-4 bg-gradient-to-l from-[#0f5e43]/10 via-emerald-50/70 to-amber-50/50 dark:from-emerald-950/60 dark:via-[#0e221b] dark:to-amber-950/20 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
            <Flame className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="text-xs sm:text-sm font-extrabold text-slate-950 dark:text-white truncate">
                {greetingHe}
                {displayName ? `, ${displayName}` : ''} · התקציר היומי שלך
              </h2>
              <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 text-[10px] font-extrabold font-mono tabular-nums">
                רצף {streakDays} ימים
              </span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/70 text-[#0f5e43] dark:text-emerald-300 text-[10px] font-extrabold font-mono tabular-nums">
                {karmaPoints} קארמה
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-600 dark:text-slate-300">
              <div className="w-24 sm:w-32 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#0f5e43] to-amber-500 transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="truncate">
                יעד הבא: <strong>{nextMilestone.labelHe}</strong> ({nextMilestone.bonusHe})
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={claimedToday}
            onClick={() => onClaimDailyStreak()}
            className={`h-8 px-3 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 transition-all ${
              claimedToday
                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-[#0f5e43] dark:text-emerald-300 cursor-default'
                : 'bg-[#0f5e43] hover:bg-[#0b4b35] text-white shadow-xs'
            }`}
          >
            {claimedToday ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{justCelebrated ? '+15 קארמה נוספו!' : 'נתבע היום'}</span>
              </>
            ) : (
              <>
                <Gift className="w-3.5 h-3.5 text-amber-300" />
                <span>תבע פרס יומי (+15)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? 'כווץ תקציר יומי' : 'הרחב תקציר יומי'}
            className="w-8 h-8 rounded-xl bg-white/80 dark:bg-[#132922] border border-slate-200/80 dark:border-[#1f3b32] text-slate-600 dark:text-slate-300 flex items-center justify-center"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Enriched Daily Pulse Bar (Hebrew Calendar, Daily Bible Quote, Horoscope & Markets via /api/daily-pulse) */}
      <div className="px-3.5 py-1.5 sm:px-4 border-t border-[#e6ece4] dark:border-[#1c352c] bg-[#f8faf7] dark:bg-[#0b1b16] flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10.5px] text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-1.5 min-w-0">
          <Calendar className="w-3 h-3 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
          <span className="font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">
            {dailyPulse.hebrewDateHe}
          </span>
          {dailyPulse.holidayOrEventHe && (
            <span className="text-slate-400 dark:text-slate-500 hidden sm:inline truncate">
              · {dailyPulse.holidayOrEventHe}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 min-w-0 max-w-full sm:max-w-[60%]">
          <BookOpen className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="truncate" title={`${dailyPulse.bibleQuoteHe} (${dailyPulse.bibleRefHe})`}>
            {dailyPulse.bibleQuoteHe}{' '}
            <span className="text-slate-400 dark:text-slate-500">({dailyPulse.bibleRefHe})</span>
          </span>
        </div>
        {expanded && (
          <div className="w-full pt-1 border-t border-[#e6ece4]/70 dark:border-[#1c352c]/80 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
            <span className="truncate">✨ הורוסקופ יומי: {dailyPulse.horoscopeSnippetHe}</span>
            <span className="truncate">📈 {dailyPulse.marketPulseHe}</span>
          </div>
        )}
      </div>

      {/* Spot C: Single-line Semantic Need-Matched Recommendation Chip (Dismissible for 24h) */}
      {digestOffer && !isDigestChipDismissed && (
        <div className="px-3.5 py-1.5 sm:px-4 border-t border-[#e6ece4] dark:border-[#1c352c] bg-[#fafcf9] dark:bg-[#0b1b16] flex items-center justify-between gap-2 text-[11px]">
          <a
            href={digestOffer.offer.url}
            target="_blank"
            rel="noopener noreferrer sponsored"
            onClick={() =>
              onClickAffiliateOffer?.(digestOffer.offer.id, digestOffer.offer.cooldownHours)
            }
            className="min-w-0 flex-1 flex items-center gap-1.5 text-slate-700 dark:text-slate-200 hover:text-[#0f5e43] dark:hover:text-emerald-300 transition-colors"
          >
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/12 dark:bg-emerald-500/20 text-[#0f5e43] dark:text-emerald-300 text-[9.5px] font-bold shrink-0">
              {digestOffer.offer.badgeHe}
            </span>
            <span className="font-semibold truncate">{digestOffer.offer.titleHe}</span>
            <ExternalLink className="w-3 h-3 shrink-0 opacity-65" />
          </a>
          {onDismissDigestChip && (
            <button
              type="button"
              onClick={() => onDismissDigestChip(digestOffer.offer.id)}
              aria-label="הסתר המלצה זו ל-24 שעות"
              title="הסתר ל-24 שעות"
              className="w-5 h-5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#173027] flex items-center justify-center shrink-0 transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* 3 Personalized Hebrew Daily Picks */}
      {expanded && digestPicks.length > 0 && (
        <div className="p-3 sm:p-3.5 space-y-2.5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {digestPicks.map((pick) => {
              const subLabel = SUBSITES.find((s) => s.id === pick.post.subsite)?.shortLabelHe || pick.post.subsite;
              return (
                <button
                  key={pick.key}
                  type="button"
                  onClick={() => onOpenPost(pick.post)}
                  className="text-right rounded-xl border border-[#e6ece4] dark:border-[#1c352c] bg-[#fafcf9] dark:bg-[#10241d] hover:border-[#0f5e43] dark:hover:border-emerald-500 p-2.5 space-y-1.5 transition-colors group"
                >
                  <div className="flex items-center justify-between gap-1.5 text-[10px]">
                    <span className="font-extrabold text-[#0f5e43] dark:text-emerald-400 inline-flex items-center gap-1">
                      {pick.icon === 'hot' ? (
                        <TrendingUp className="w-3 h-3 text-rose-500" />
                      ) : pick.icon === 'city' ? (
                        <MapPin className="w-3 h-3 text-emerald-500" />
                      ) : (
                        <HelpCircle className="w-3 h-3 text-indigo-500" />
                      )}
                      {pick.tagHe}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 truncate">{subLabel}</span>
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug group-hover:text-[#0f5e43] dark:group-hover:text-emerald-300">
                    {pick.post.title}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-1.5">
              {STREAK_MILESTONES.map((m) => {
                const unlocked = streakDays >= m.days;
                return (
                  <span
                    key={m.days}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold inline-flex items-center gap-1 ${
                      unlocked
                        ? 'bg-emerald-100 dark:bg-emerald-950/70 text-[#0f5e43] dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-[#132922] text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Award className="w-2.5 h-2.5" />
                    {m.labelHe}
                  </span>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onSelectSubsite('ask')}
              className="text-[11px] font-bold text-[#0f5e43] dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              <span>לשאלות אנונימיות ווידויים ←</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
