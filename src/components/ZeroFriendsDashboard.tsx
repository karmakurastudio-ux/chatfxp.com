import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  ExternalLink,
  Film,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { SemanticMatchResult } from '../config/affiliates';
import { sendCoreOsEvent } from '../lib/coreOsClient';
import {
  buildMicroDropGoHref,
  FALLBACK_MICRO_DROPS,
  fetchMicroDrops,
  getSideFeedClickScores,
  prioritizeByClickScores,
  recordSideFeedClick,
  type MicroDropItem,
} from '../lib/portalPulseAndDrops';
import type { PublicProfile, SubsiteId } from '../types/portal';
import {
  DISCOVERY_OPEN_GROUPS,
  DISCOVERY_PUBLIC_REELS,
  fetchFrankfurterForexRates,
  fetchLiveNewsAndFinanceRss,
  loadDiscoveryJoinedIds,
  saveDiscoveryJoinedIds,
  type ForexSnapshot,
  type LiveRssHeadline,
} from '../services/liveSources';
import { SYSTEM_DISCOVERY_PROFILES } from '../data/discoveryShowcaseSeed';

interface ZeroFriendsDashboardProps {
  detectedCity: string;
  refreshIntervalSec: number;
  liveRefreshPaused: boolean;
  realFriendsCount?: number;
  communityMembers?: PublicProfile[];
  dealsOffers?: readonly SemanticMatchResult[];
  onClickAffiliateOffer?: (offerId: string, cooldownHours: number) => void;
  onStartDirectChat?: (uid: string, displayName: string, prompt?: string) => void;
  onOpenProfilePeek?: (profile: PublicProfile) => void;
  onChangeRefreshInterval: (sec: number) => void;
  onTogglePauseRefresh: () => void;
  onSelectSubsite: (subsite: SubsiteId) => void;
  onOpenReelsVideo?: () => void;
  onOpenInviteFriends?: () => void;
  onNotify?: (msg: string) => void;
  defaultExpanded?: boolean;
}

export const ZeroFriendsDashboard: React.FC<ZeroFriendsDashboardProps> = ({
  detectedCity,
  refreshIntervalSec,
  liveRefreshPaused,
  realFriendsCount: _realFriendsCount = 0,
  communityMembers = [],
  dealsOffers = [],
  onClickAffiliateOffer,
  onStartDirectChat,
  onOpenProfilePeek,
  onChangeRefreshInterval,
  onTogglePauseRefresh,
  onSelectSubsite,
  onOpenReelsVideo,
  onOpenInviteFriends,
  onNotify,
  defaultExpanded = false,
}) => {
  const [joinedIds, setJoinedIds] = useState<string[]>(loadDiscoveryJoinedIds);
  const [dealsOfferIdx, setDealsOfferIdx] = useState(0);
  const [microDrops, setMicroDrops] = useState<MicroDropItem[]>(() => [...FALLBACK_MICRO_DROPS]);
  const [clickScores, setClickScores] = useState<Record<string, number>>(getSideFeedClickScores);
  const [headlines, setHeadlines] = useState<LiveRssHeadline[]>([]);
  const [forex, setForex] = useState<ForexSnapshot | null>(null);
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState<string>(() =>
    new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  );
  const [refreshing, setRefreshing] = useState(false);
  const [expanded, setExpanded] = useState(defaultExpanded);

  useEffect(() => {
    let active = true;
    void fetchMicroDrops().then((drops) => {
      if (active && drops.length > 0) setMicroDrops(drops);
    });
    return () => {
      active = false;
    };
  }, []);

  const dealsMicroDrops = useMemo(
    () => microDrops.filter((d) => d.slot === 'deals' || d.slot === 'both'),
    [microDrops],
  );

  const combinedDealsEntries = useMemo(() => {
    const entries: Array<
      | { kind: 'micro_drop'; drop: MicroDropItem }
      | { kind: 'affiliate'; match: SemanticMatchResult }
    > = [];
    for (const drop of dealsMicroDrops) {
      entries.push({ kind: 'micro_drop', drop });
    }
    for (const match of dealsOffers) {
      entries.push({ kind: 'affiliate', match });
    }
    return entries;
  }, [dealsMicroDrops, dealsOffers]);

  const activeDealEntry =
    combinedDealsEntries.length > 0
      ? combinedDealsEntries[dealsOfferIdx % combinedDealsEntries.length]
      : null;

  const orderedOpenGroups = useMemo(
    () =>
      prioritizeByClickScores(
        DISCOVERY_OPEN_GROUPS,
        (g) => [g.subsiteTarget, g.id],
        clickScores,
      ),
    [clickScores],
  );

  const spotlightMembers =
    communityMembers.length > 0 ? communityMembers.slice(0, 6) : [...SYSTEM_DISCOVERY_PROFILES];

  const runLiveRefresh = useCallback(async (manual = false) => {
    setRefreshing(true);
    try {
      const [rssRes, forexRes] = await Promise.all([
        fetchLiveNewsAndFinanceRss(),
        fetchFrankfurterForexRates(),
      ]);
      setHeadlines(rssRes.items.slice(0, 3));
      setForex(forexRes);
      setLastUpdatedLabel(
        new Date().toLocaleTimeString('he-IL', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      );
      if (manual) {
        onNotify?.('לוח הגילוי הציבורי והמבזקים עודכנו בהצלחה');
      }
    } finally {
      setRefreshing(false);
    }
  }, [onNotify]);

  useEffect(() => {
    void runLiveRefresh(false);
  }, [runLiveRefresh]);

  useEffect(() => {
    if (liveRefreshPaused) return;
    const ms = Math.max(60, Math.min(180, refreshIntervalSec)) * 1000;
    const id = window.setInterval(() => {
      void runLiveRefresh(false);
    }, ms);
    return () => window.clearInterval(id);
  }, [liveRefreshPaused, refreshIntervalSec, runLiveRefresh]);

  const handleToggleJoin = (entityId: string, titleHe: string) => {
    setJoinedIds((prev) => {
      const exists = prev.includes(entityId);
      const next = exists ? prev.filter((id) => id !== entityId) : [...prev, entityId];
      saveDiscoveryJoinedIds(next);
      if (!exists) {
        const matched = DISCOVERY_OPEN_GROUPS.find((g) => g.id === entityId);
        void sendCoreOsEvent('group_joined', {
          groupId: entityId,
          titleHe,
          kind: matched?.kind || 'group',
        });
      }
      onNotify?.(exists ? `הוסרת מ-${titleHe}` : `הצטרפת בהצלחה אל "${titleHe}"!`);
      return next;
    });
  };

  return (
    <section
      dir="rtl"
      aria-label="לוח גילוי ציבורי ועדכונים חיים"
      className={`rounded-2xl bg-white/92 dark:bg-[#0c1e19]/92 border border-[#dce3d7] dark:border-[#1c362d] shadow-xs backdrop-blur-xl transition-all ${
        expanded ? 'p-4 space-y-4' : 'px-3.5 py-2.5'
      }`}
    >
      {/* Top Header + Compact Collapsed Preview + Expand Toggle */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 ${
          expanded ? 'pb-3 border-b border-slate-200/75 dark:border-emerald-900/50' : ''
        }`}
      >
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="min-w-0 flex-1 text-right group"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
            <h2 className="text-xs sm:text-sm font-extrabold text-slate-950 dark:text-white group-hover:text-[#0f5e43] dark:group-hover:text-emerald-300 truncate transition-colors">
              לוח גילוי ציבורי חי · {detectedCity || 'ישראל'}
            </h2>
            {!expanded && (
              <span className="hidden md:inline text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {headlines[0]?.titleHe
                  ? `— ${headlines[0].titleHe}`
                  : '— קהילות פתוחות, רילס ומבזקי RSS חיים'}
              </span>
            )}
          </div>
          {expanded && (
            <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
              קהילות פתוחות, עמודים, פורומים ורילס מובילים — הצטרפו בלחיצה אחת או הזמינו חברים
            </p>
          )}
        </button>

        {/* Live Auto-Refresh Controls + Expand Toggle */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] shrink-0">
          {expanded && (
            <>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100/90 dark:bg-[#112620] text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                <Clock className="w-3 h-3 text-[#0f5e43] dark:text-emerald-400" />
                <span>עודכן: {lastUpdatedLabel}</span>
              </span>

              <select
                aria-label="תדירות רענון אוטומטי"
                value={refreshIntervalSec}
                onChange={(e) => onChangeRefreshInterval(Number(e.target.value))}
                className="h-7 px-2 rounded-lg bg-slate-100/90 dark:bg-[#112620] border border-slate-200 dark:border-emerald-900/60 text-[11px] font-bold text-slate-700 dark:text-slate-200 focus:outline-none"
              >
                <option value={60}>כל 60 שנ׳</option>
                <option value={90}>כל 90 שנ׳</option>
                <option value={120}>כל 120 שנ׳</option>
                <option value={180}>כל 180 שנ׳</option>
              </select>

              <button
                type="button"
                onClick={onTogglePauseRefresh}
                aria-pressed={liveRefreshPaused}
                title={liveRefreshPaused ? 'חדש רענון אוטומטי' : 'השהה רענון אוטומטי'}
                className={`h-7 px-2 rounded-lg font-bold inline-flex items-center gap-1 transition-colors ${
                  liveRefreshPaused
                    ? 'bg-amber-500/20 text-amber-800 dark:text-amber-200'
                    : 'bg-slate-100/90 dark:bg-[#112620] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#19352b]'
                }`}
              >
                {liveRefreshPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                <span>{liveRefreshPaused ? 'מושהה' : 'חי'}</span>
              </button>

              <button
                type="button"
                onClick={() => void runLiveRefresh(true)}
                disabled={refreshing}
                className="h-7 px-2.5 rounded-lg bg-[#0f5e43] hover:bg-[#0b4a34] text-white font-bold inline-flex items-center gap-1 disabled:opacity-60 transition-colors"
              >
                <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
                <span>רענן</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="h-7 px-2.5 rounded-lg bg-[#f2f4ef] dark:bg-[#132922] hover:bg-[#e5ede3] dark:hover:bg-[#19362d] text-slate-700 dark:text-slate-200 font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
          >
            <span>{expanded ? 'כווץ' : 'גלה קהילות ומבזקים'}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-4">
      {/* Live External Feed Snapshot Strip (Google News RSS + Frankfurter Forex) */}
      {(headlines.length > 0 || forex) && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
          <div className="lg:col-span-2 rounded-xl bg-[#f5f7f2] dark:bg-[#10251e] border border-[#e3e8de] dark:border-[#1c382f] p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-[#0f5e43] dark:text-emerald-300">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>מבזקי חדשות וכלכלה חיים (RSS)</span>
              </span>
              <button
                type="button"
                onClick={() => onSelectSubsite('news')}
                className="hover:underline text-[10.5px]"
              >
                לכל המבזקים ←
              </button>
            </div>
            <ul className="space-y-1">
              {headlines.map((item) => (
                <li key={item.id} className="text-xs text-slate-800 dark:text-slate-100 truncate">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#0f5e43] dark:hover:text-emerald-300 hover:underline"
                  >
                    • {item.titleHe}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {forex && (
            <div className="rounded-xl bg-[#fbf8f0] dark:bg-[#14231c] border border-amber-200/70 dark:border-amber-700/30 p-2.5 flex flex-col justify-between">
              <div className="flex items-center justify-between text-[11px] font-extrabold text-amber-800 dark:text-amber-300">
                <span className="inline-flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>שערי מט״ח · Frankfurter</span>
                </span>
                <span className="font-mono text-[10px] opacity-80">{forex.date}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 mt-1.5">
                {forex.rates.slice(0, 4).map((r) => (
                  <div
                    key={r.pair}
                    className="rounded-lg bg-white/80 dark:bg-[#0d1c17] px-2 py-1 flex items-center justify-between text-[11px]"
                  >
                    <span className="font-bold text-slate-700 dark:text-slate-200">{r.labelHe}</span>
                    <span className="font-mono font-extrabold tabular-nums text-slate-950 dark:text-white">
                      {r.rate.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Open Community Members — Instant Profile View & Direct Chat (Zero Friend-Request Gate) */}
      {spotlightMembers.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
              <span>חברי קהילה פתוחים לצ׳אט ישיר עכשיו (ללא המתנה לאישור חברות)</span>
            </h3>
          </div>
          <div className="flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-1">
            {spotlightMembers.map((member) => (
              <div
                key={member.uid}
                className="w-48 shrink-0 rounded-xl bg-[#f8f9f6] dark:bg-[#10241d] border border-[#e3e7de] dark:border-[#1c372d] p-2.5 flex flex-col justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => onOpenProfilePeek?.(member)}
                  className="flex items-center gap-2 text-right min-w-0 group"
                >
                  <img
                    src={member.avatarUrl}
                    alt={member.displayName}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover shrink-0 border border-emerald-500/30 bg-white"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11.5px] font-extrabold text-slate-900 dark:text-white truncate group-hover:text-[#0f5e43] dark:group-hover:text-emerald-300">
                      {member.displayName}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {member.activityStatusHe || member.occupation || member.city}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onStartDirectChat?.(
                        member.uid,
                        member.displayName,
                        `היי ${member.displayName.split(' ')[0]}! ראיתי את הפרופיל שלך ב-chatfxp`,
                      )
                    }
                    className="flex-1 h-7 px-2 rounded-lg bg-[#0f5e43] hover:bg-[#0b4a34] text-white text-[10.5px] font-bold transition-colors"
                  >
                    שלח הודעה
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenProfilePeek?.(member)}
                    className="h-7 px-2 rounded-lg bg-white dark:bg-[#0b1914] border border-slate-200 dark:border-emerald-900/60 text-[10.5px] font-bold text-slate-700 dark:text-slate-200 hover:border-[#0f5e43]"
                  >
                    פרופיל
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Suggested Open Groups, Pages & Forums (1-Click Join / Follow) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
            <span>קבוצות פתוחות, עמודים ופורומים מומלצים להצטרפות</span>
          </h3>
          {onOpenInviteFriends && (
            <button
              type="button"
              onClick={onOpenInviteFriends}
              className="text-[11px] font-bold text-[#0f5e43] dark:text-emerald-300 hover:underline"
            >
              + הזמן חברים אישיים
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {orderedOpenGroups.map((item) => {
            const joined = joinedIds.includes(item.id);
            return (
              <article
                key={item.id}
                className="rounded-xl bg-[#f8f9f6] dark:bg-[#10241d] border border-[#e3e7de] dark:border-[#1c372d] p-3 flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1.5 text-[10.5px]">
                    <span className="font-bold text-[#0f5e43] dark:text-emerald-300">
                      {item.categoryHe}
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400">
                      {item.membersLabelHe}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setClickScores(recordSideFeedClick(item.subsiteTarget));
                      onSelectSubsite(item.subsiteTarget as SubsiteId);
                    }}
                    className="text-right text-xs font-extrabold text-slate-950 dark:text-white hover:text-[#0f5e43] dark:hover:text-emerald-300 leading-snug block"
                  >
                    {item.titleHe}
                  </button>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">
                    {item.subtitleHe}
                  </p>

                  {/* Spot B: Native community tip & subtle Easter-egg micro-drop inside the existing Deals card */}
                  {item.id === 'disc-grp-deals' && activeDealEntry && (
                    <div className="mt-1.5 rounded-lg bg-white/90 dark:bg-[#0b1914] border border-[#dce4d9] dark:border-[#1e3a30] p-2 space-y-1">
                      <div className="flex items-center justify-between gap-1 text-[9.5px]">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/12 dark:bg-emerald-500/20 text-[#0f5e43] dark:text-emerald-300 font-bold">
                          {activeDealEntry.kind === 'micro_drop'
                            ? `המלצה · ${activeDealEntry.drop.authorName}`
                            : activeDealEntry.match.offer.badgeHe}
                        </span>
                        {combinedDealsEntries.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setDealsOfferIdx((i) => i + 1)}
                            className="text-slate-500 dark:text-slate-400 hover:text-[#0f5e43] dark:hover:text-emerald-300 font-semibold"
                          >
                            הטיפ הבא ↻
                          </button>
                        )}
                      </div>
                      {activeDealEntry.kind === 'micro_drop' ? (
                        <div className="space-y-1">
                          <p className="text-[10.5px] text-slate-700 dark:text-slate-200 leading-snug line-clamp-2">
                            {activeDealEntry.drop.textHe}
                          </p>
                          <a
                            href={buildMicroDropGoHref(activeDealEntry.drop.offerId)}
                            target="_blank"
                            rel="noopener noreferrer sponsored"
                            onClick={() => onClickAffiliateOffer?.(activeDealEntry.drop.offerId, 24)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0f5e43] dark:text-emerald-300 hover:underline leading-snug"
                          >
                            <span>{activeDealEntry.drop.linkLabelHe}</span>
                            <ExternalLink className="w-2.5 h-2.5 shrink-0 opacity-75" />
                          </a>
                        </div>
                      ) : (
                        <a
                          href={activeDealEntry.match.offer.url}
                          target="_blank"
                          rel="noopener noreferrer sponsored"
                          onClick={() =>
                            onClickAffiliateOffer?.(
                              activeDealEntry.match.offer.id,
                              activeDealEntry.match.offer.cooldownHours,
                            )
                          }
                          className="block text-[11px] font-bold text-slate-900 dark:text-white hover:text-[#0f5e43] dark:hover:text-emerald-300 leading-snug"
                        >
                          <span className="inline-flex items-center gap-1">
                            <span>{activeDealEntry.match.offer.titleHe}</span>
                            <ExternalLink className="w-2.5 h-2.5 shrink-0 opacity-70" />
                          </span>
                        </a>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleJoin(item.id, item.titleHe)}
                    aria-pressed={joined}
                    className={`flex-1 h-7.5 px-2.5 rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center gap-1 transition-colors ${
                      joined
                        ? 'bg-emerald-500/15 text-[#0f5e43] dark:text-emerald-300 border border-emerald-500/35'
                        : 'bg-[#0f5e43] hover:bg-[#0b4a34] text-white'
                    }`}
                  >
                    {joined ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                    <span>
                      {joined
                        ? item.kind === 'page'
                          ? 'עוקב/ת'
                          : 'הצטרפת'
                        : item.kind === 'page'
                          ? 'עקוב'
                          : 'הצטרף'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectSubsite(item.subsiteTarget as SubsiteId)}
                    className="h-7.5 px-2.5 rounded-lg bg-white dark:bg-[#0b1914] border border-slate-200 dark:border-emerald-900/60 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-[#0f5e43]"
                  >
                    כניסה
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Trending Public Reels Strip */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
            <Film className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>רילס ציבוריים מומלצים</span>
          </h3>
          {onOpenReelsVideo && (
            <button
              type="button"
              onClick={onOpenReelsVideo}
              className="text-[11px] font-bold text-[#0f5e43] dark:text-emerald-300 hover:underline"
            >
              לכל סרטוני ה-Reels ←
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {DISCOVERY_PUBLIC_REELS.map((reel) => (
            <button
              key={reel.id}
              type="button"
              onClick={() => onOpenReelsVideo?.()}
              className={`rounded-xl bg-gradient-to-l ${reel.gradientClass} text-white p-3 text-right flex flex-col justify-between min-h-[96px] hover:opacity-95 transition-opacity`}
            >
              <div className="flex items-center justify-between text-[10px] text-white/85">
                <span className="font-bold">{reel.tagHe}</span>
                <span className="font-mono px-1.5 py-0.5 rounded bg-black/30">{reel.durationLabel}</span>
              </div>
              <div className="mt-2">
                <div className="text-xs font-extrabold leading-snug line-clamp-2">{reel.titleHe}</div>
                <div className="text-[10px] text-white/75 mt-1">
                  {reel.creatorHe} · {reel.viewsLabel}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
        </div>
      )}
    </section>
  );
};
