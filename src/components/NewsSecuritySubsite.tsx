import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  Copy,
  ExternalLink,
  Flame,
  Globe,
  Heart,
  Laptop,
  LayoutGrid,
  List,
  MapPin,
  Music,
  Newspaper,
  Package,
  RefreshCw,
  Search,
  Share2,
  Shield,
  ShieldAlert,
  TrendingUp,
  Tv,
  Wallet,
} from 'lucide-react';
import {
  RSS_TOPICS,
  type NetworkInfo,
  type RssArticle,
  type RssTopicId,
  type SecurityScanResult,
  type WeeklyParashaInfo,
} from '../types/portal';
import { formatHebrewTimeAgo } from '../utils/formatters';
import { ParashaBarMitzvahStudio } from './ParashaBarMitzvahStudio';
import techPhotoImg from '../assets/images/feat_hardware_tech_1797249776648.jpg';
import rooftopPhotoImg from '../assets/images/nightlife_bangkok_rooftop_1797079825218.jpg';
import musicPhotoImg from '../assets/images/feat_music_nightlife_1797249788629.jpg';
import economyPhotoImg from '../assets/images/feat_marketplace_deals_1797249776563.jpg';
import unboxingPhotoImg from '../assets/images/feat_memes_comedy_1797249774593.jpg';
import heroThailandImg from '../assets/images/thailand_portal_hero_1797340556172.jpg';
import beachPhotoImg from '../assets/images/partners_thailand_beach_1797079825560.jpg';
import communityPhotoImg from '../assets/images/feat_community_forums_1797249775510.jpg';

interface NewsSecuritySubsiteProps {
  initialScanTarget?: string;
  detectedCity: string;
  gpsCoords: { lat: number; lng: number } | null;
  onRequestGps: () => void;
  onShareArticleToForum: (article: RssArticle) => void;
}

const RSS_SOURCES = [
  { id: 'all', label: 'כל המקורות' },
  { id: 'ynet', label: 'ynet' },
  { id: 'calcalist', label: 'כלכליסט' },
  { id: 'walla', label: 'וואלה' },
  { id: 'google', label: 'Google News' },
] as const;

const TOPIC_ICONS: Record<RssTopicId, typeof Flame> = {
  tabloids: Flame,
  music_celebs: Music,
  economy: Wallet,
  invest_tech: TrendingUp,
  unboxing_influencers: Package,
  parasha_barmitzvah: BookOpen,
};

const TOPIC_PHOTOS: Record<RssTopicId, string[]> = {
  invest_tech: [techPhotoImg, rooftopPhotoImg, communityPhotoImg],
  tabloids: [rooftopPhotoImg, musicPhotoImg, beachPhotoImg],
  music_celebs: [musicPhotoImg, rooftopPhotoImg, communityPhotoImg],
  economy: [economyPhotoImg, techPhotoImg, heroThailandImg],
  unboxing_influencers: [unboxingPhotoImg, techPhotoImg, economyPhotoImg],
  parasha_barmitzvah: [heroThailandImg, beachPhotoImg, communityPhotoImg],
};

function getArticleEditorialPhoto(article: RssArticle, idx: number): string {
  const pool = TOPIC_PHOTOS[article.topicId] || [heroThailandImg, techPhotoImg, beachPhotoImg];
  return pool[idx % pool.length];
}

function getBaseLikeCount(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) % 140;
  return 28 + hash;
}

const NEWS_LIKES_KEY = 'chatfxp-news-likes-v1';
const NEWS_SAVED_KEY = 'chatfxp-news-saved-v1';

type TopicFilter = 'all' | 'saved' | RssTopicId;

interface ArticleBeamStyle {
  beamClass: string;
  sideBorderClass: string;
  badgeClass: string;
  dotClass: string;
  labelHe: string;
  isBreaking: boolean;
}

const BREAKING_KEYWORDS = ['מבזק', 'דחוף', 'ראשוני', 'חירום', 'דרמה', 'חשיפה', 'אזעקה', 'שבר שיא'];

function getArticleBeamStyle(article: RssArticle, forceBreaking = false): ArticleBeamStyle {
  const hay = `${article.title} ${article.categoryHe}`;
  const isUrgent = forceBreaking || BREAKING_KEYWORDS.some((kw) => hay.includes(kw));
  if (isUrgent) {
    return {
      beamClass:
        'bg-gradient-to-l from-rose-600 via-red-500 to-amber-500 shadow-[0_0_12px_rgba(225,29,72,0.55)]',
      sideBorderClass: 'border-r-4 border-r-rose-600',
      badgeClass: 'bg-rose-600 text-white',
      dotClass: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.85)]',
      labelHe: 'מבזק חם',
      isBreaking: true,
    };
  }
  switch (article.topicId) {
    case 'tabloids':
      return {
        beamClass:
          'bg-gradient-to-l from-amber-400 via-yellow-400 to-orange-400 shadow-[0_0_12px_rgba(234,179,8,0.5)]',
        sideBorderClass: 'border-r-4 border-r-amber-400',
        badgeClass: 'bg-amber-400 text-slate-950',
        dotClass: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.85)]',
        labelHe: 'רכילות ובידור',
        isBreaking: false,
      };
    case 'economy':
      return {
        beamClass:
          'bg-gradient-to-l from-blue-600 via-sky-500 to-cyan-400 shadow-[0_0_12px_rgba(37,99,235,0.5)]',
        sideBorderClass: 'border-r-4 border-r-blue-600',
        badgeClass: 'bg-blue-600 text-white',
        dotClass: 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.85)]',
        labelHe: 'כלכלה ושווקים',
        isBreaking: false,
      };
    case 'invest_tech':
      return {
        beamClass:
          'bg-gradient-to-l from-violet-600 via-purple-500 to-indigo-400 shadow-[0_0_12px_rgba(124,58,237,0.5)]',
        sideBorderClass: 'border-r-4 border-r-violet-600',
        badgeClass: 'bg-violet-600 text-white',
        dotClass: 'bg-violet-500 shadow-[0_0_8px_rgba(139,92,246,0.85)]',
        labelHe: 'הייטק וחדשנות',
        isBreaking: false,
      };
    case 'music_celebs':
      return {
        beamClass:
          'bg-gradient-to-l from-fuchsia-600 via-pink-500 to-rose-400 shadow-[0_0_12px_rgba(219,39,119,0.5)]',
        sideBorderClass: 'border-r-4 border-r-fuchsia-500',
        badgeClass: 'bg-fuchsia-600 text-white',
        dotClass: 'bg-fuchsia-500 shadow-[0_0_8px_rgba(217,70,239,0.85)]',
        labelHe: 'מוזיקה וסלבס',
        isBreaking: false,
      };
    default:
      return {
        beamClass:
          'bg-gradient-to-l from-[#0f5e43] via-emerald-500 to-[#e2b35b] shadow-[0_0_10px_rgba(15,94,67,0.45)]',
        sideBorderClass: 'border-r-4 border-r-emerald-600',
        badgeClass: 'bg-[#0f5e43] text-white',
        dotClass: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]',
        labelHe: article.topicLabelHe,
        isBreaking: false,
      };
  }
}

const TOPIC_DESK_BEAM: Record<RssTopicId, string> = {
  tabloids: 'from-amber-400 via-yellow-400 to-orange-400',
  music_celebs: 'from-fuchsia-600 via-pink-500 to-rose-400',
  economy: 'from-blue-600 via-sky-500 to-cyan-400',
  invest_tech: 'from-violet-600 via-purple-500 to-indigo-400',
  unboxing_influencers: 'from-emerald-600 via-teal-500 to-amber-400',
  parasha_barmitzvah: 'from-amber-500 via-[#e2b35b] to-emerald-600',
};

export function NewsSecuritySubsite({
  initialScanTarget,
  detectedCity,
  gpsCoords,
  onRequestGps,
  onShareArticleToForum,
}: NewsSecuritySubsiteProps) {
  const [activeTopic, setActiveTopic] = useState<TopicFilter>('all');
  const [activeSource, setActiveSource] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'desks' | 'stream'>('desks');
  const [newsSearch, setNewsSearch] = useState('');

  const [articles, setArticles] = useState<RssArticle[]>([]);
  const [liveSources, setLiveSources] = useState<string[]>([]);
  const [topicCounts, setTopicCounts] = useState<Partial<Record<RssTopicId, number>>>({});
  const [parasha, setParasha] = useState<WeeklyParashaInfo | null>(null);
  const [loadingRss, setLoadingRss] = useState(true);

  const [likedIds, setLikedIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(NEWS_LIKES_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(NEWS_SAVED_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [networkInfo, setNetworkInfo] = useState<NetworkInfo | null>(null);
  const [loadingNet, setLoadingNet] = useState(true);

  const [scanInput, setScanInput] = useState(initialScanTarget || 'chatfxp.com');
  const [scanResult, setScanResult] = useState<SecurityScanResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');

  const securitySectionRef = useRef<HTMLDivElement | null>(null);

  const [screenInfo] = useState(() =>
    typeof window !== 'undefined'
      ? `${window.screen.width}×${window.screen.height} · ${Intl.DateTimeFormat().resolvedOptions().timeZone}`
      : '—',
  );

  const toggleLikeArticle = (id: string) => {
    setLikedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(NEWS_LIKES_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const [copiedArticleId, setCopiedArticleId] = useState<string | null>(null);

  const toggleSaveArticle = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(NEWS_SAVED_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const copyArticleLink = (article: RssArticle) => {
    const shareText = `${article.title} — ${article.link}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        void navigator.clipboard.writeText(shareText);
      }
    } catch {
      /* ignore clipboard permission failure */
    }
    setCopiedArticleId(article.id);
    window.setTimeout(() => {
      setCopiedArticleId((prev) => (prev === article.id ? null : prev));
    }, 1800);
  };

  const fetchRss = async (source: string) => {
    setLoadingRss(true);
    try {
      const res = await fetch(`/api/rss?source=${encodeURIComponent(source)}&topic=all`);
      const data = (await res.json()) as {
        items?: RssArticle[];
        liveSources?: string[];
        topicCounts?: Partial<Record<RssTopicId, number>>;
        parasha?: WeeklyParashaInfo;
      };
      setArticles(data.items || []);
      setLiveSources(data.liveSources || []);
      setTopicCounts(data.topicCounts || {});
      if (data.parasha) setParasha(data.parasha);
    } catch {
      setArticles([]);
    } finally {
      setLoadingRss(false);
    }
  };

  const fetchNetwork = async () => {
    setLoadingNet(true);
    try {
      const res = await fetch('/api/network/me');
      const data = (await res.json()) as NetworkInfo;
      setNetworkInfo(data);
    } catch {
      setNetworkInfo(null);
    } finally {
      setLoadingNet(false);
    }
  };

  const runSecurityScan = async (targetToScan: string) => {
    const trimmed = targetToScan.trim();
    if (!trimmed) return;
    setScanning(true);
    setScanError('');
    try {
      const res = await fetch('/api/security/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: trimmed }),
      });
      const data = (await res.json()) as SecurityScanResult & { error?: string };
      if (!res.ok) {
        setScanError(data.error || 'הסריקה נכשלה');
        setScanResult(null);
      } else {
        setScanResult(data);
      }
    } catch {
      setScanError('לא ניתן להתחבר לשרת הסריקה כרגע.');
    } finally {
      setScanning(false);
    }
  };

  useEffect(() => {
    void fetchRss(activeSource);
  }, [activeSource]);

  useEffect(() => {
    void fetchNetwork();
  }, []);

  useEffect(() => {
    if (initialScanTarget) {
      setScanInput(initialScanTarget);
      void runSecurityScan(initialScanTarget);
      securitySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [initialScanTarget]);

  const filteredArticles = useMemo(() => {
    const q = newsSearch.trim().toLowerCase();
    return articles.filter((a) => {
      if (activeTopic === 'saved') {
        if (!savedIds.includes(a.id)) return false;
      } else if (activeTopic !== 'all' && a.topicId !== activeTopic) {
        return false;
      }
      if (q) {
        const hay = `${a.title} ${a.summary} ${a.sourceName} ${a.topicLabelHe} ${a.categoryHe}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [articles, activeTopic, newsSearch, savedIds]);

  const articlesByTopic = useMemo(() => {
    const map: Record<RssTopicId, RssArticle[]> = {
      tabloids: [],
      music_celebs: [],
      economy: [],
      invest_tech: [],
      unboxing_influencers: [],
      parasha_barmitzvah: [],
    };
    for (const a of filteredArticles) {
      if (map[a.topicId]) map[a.topicId].push(a);
    }
    return map;
  }, [filteredArticles]);

  const leadArticle = filteredArticles[0] || null;
  const featuredPhotoCards = useMemo(() => filteredArticles.slice(1, 7), [filteredArticles]);
  const activeTopicMeta =
    activeTopic === 'all' || activeTopic === 'saved'
      ? null
      : RSS_TOPICS.find((t) => t.id === activeTopic) || null;

  const handleShareParashaToForum = (p: WeeklyParashaInfo) => {
    onShareArticleToForum({
      id: `parasha-${p.shabbatDateIso}`,
      sourceId: 'google',
      sourceName: 'מדור פרשת השבוע',
      topicId: 'parasha_barmitzvah',
      topicLabelHe: 'פרשת השבוע ובר מצווה',
      title: `${p.parashaHe} (${p.hebrewDateHe}) — דבר תורה ומסר לשבת`,
      summary: `${p.summaryHe} מסר מרכזי: ${p.keyMessageHe} · הדלקת נרות ת״א ${p.candleLightingTlv}, ירושלים ${p.candleLightingJlm}.`,
      link: 'https://www.hebcal.com/shabbat',
      publishedAt: new Date().toISOString(),
      categoryHe: 'פרשת השבוע',
    });
  };

  return (
    <div className="space-y-5">
      {/* ── TROPICAL EMERALD & GOLD EDITORIAL HERO BANNER ── */}
      <section className="rounded-2xl overflow-hidden bg-gradient-to-l from-[#0a3f2d] via-[#0f5e43] to-[#147454] text-white px-5 py-5 sm:px-6 sm:py-6 shadow-sm border border-[#0f5e43]/30">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-white/12 border border-white/20 flex items-center justify-center shrink-0">
              <Newspaper className="w-6 h-6 text-[#e2b35b]" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight">
                  {activeTopicMeta ? activeTopicMeta.labelHe : 'חדשות היום ב-chatfxp'}
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#c79236] text-[#08251b]">
                  <Flame className="w-3 h-3" />
                  חי · {liveSources.length > 0 ? liveSources.length : 6} מקורות
                </span>
              </div>
              <p className="text-xs sm:text-sm text-emerald-100/90 mt-1 max-w-2xl leading-relaxed">
                {activeTopicMeta
                  ? activeTopicMeta.descriptionHe
                  : liveSources.length > 0
                    ? `מבזקים, הייטק, כלכלה, תרבות, מוזיקה ופרשת השבוע בעברית · מחובר ל-${liveSources.join(' · ')}`
                    : 'מבזקים, הייטק, כלכלה, תרבות, מוזיקה ופרשת השבוע בעברית — מתעדכן בזמן אמת.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void fetchRss(activeSource)}
              className="h-10 px-4 rounded-xl bg-white text-[#0c4a35] hover:bg-emerald-50 text-xs font-extrabold inline-flex items-center gap-2 shadow-sm transition-colors whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingRss ? 'animate-spin' : ''}`} />
              <span>רענן חדשות חמות</span>
            </button>
            <button
              type="button"
              onClick={() =>
                securitySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="h-10 px-3.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Shield className="w-3.5 h-3.5 text-[#e2b35b]" />
              <span className="hidden sm:inline">סורק אבטחה ו-IP</span>
            </button>
          </div>
        </div>
      </section>

      {/* ── CLEAN SEARCH & TOPIC FILTER CARD ── */}
      <section className="bg-white dark:bg-[#0f1f1a] border border-[#e2e5dc] dark:border-[#1c352c] rounded-2xl p-4 space-y-3.5 shadow-sm">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={newsSearch}
              onChange={(e) => setNewsSearch(e.target.value)}
              placeholder="חפש נושא חדשותי בעברית (למשל: הייטק, כלכלה, מוזיקה, ספורט)..."
              className="w-full h-10 pr-10 pl-3 rounded-xl bg-[#f4f6f2] dark:bg-[#132922] border border-transparent focus:border-[#0f5e43] dark:focus:border-emerald-400 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none transition-colors"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#f4f6f2] dark:bg-[#132922]">
              {RSS_SOURCES.map((src) => (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => setActiveSource(src.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    activeSource === src.id
                      ? 'bg-white dark:bg-[#0f1f1a] text-[#0f5e43] dark:text-emerald-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {src.label}
                </button>
              ))}
            </div>

            {activeTopic === 'all' && (
              <div className="flex items-center gap-0.5 p-1 rounded-xl bg-[#f4f6f2] dark:bg-[#132922]">
                <button
                  type="button"
                  onClick={() => setViewMode('desks')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    viewMode === 'desks'
                      ? 'bg-white dark:bg-[#0f1f1a] text-[#0f5e43] dark:text-emerald-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  עמוד שער
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('stream')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    viewMode === 'stream'
                      ? 'bg-white dark:bg-[#0f1f1a] text-[#0f5e43] dark:text-emerald-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  רשימה
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Wrapped Topic Pills (No Horizontal Scrollbar) */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTopic('all')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
              activeTopic === 'all'
                ? 'theme-accent-btn shadow-xs'
                : 'bg-[#f4f6f2] dark:bg-[#132922] text-slate-700 dark:text-slate-300 hover:bg-[#e5ebe3] dark:hover:bg-[#19352b]'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
            הכל
            <span className="opacity-75 font-mono tabular-nums">({articles.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTopic('saved')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
              activeTopic === 'saved'
                ? 'bg-[#c79236] text-[#08251b] shadow-xs'
                : 'bg-amber-50/80 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/50'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${savedIds.length > 0 ? 'fill-current' : ''}`} />
            שמורים
            <span className="opacity-80 font-mono tabular-nums">({savedIds.length})</span>
          </button>

          {RSS_TOPICS.map((topic) => {
            const Icon = TOPIC_ICONS[topic.id];
            const isSelected = activeTopic === topic.id;
            const count = topicCounts[topic.id] ?? articlesByTopic[topic.id]?.length ?? 0;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setActiveTopic(topic.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'theme-accent-btn shadow-xs'
                    : 'bg-[#f4f6f2] dark:bg-[#132922] text-slate-700 dark:text-slate-300 hover:bg-[#e5ebe3] dark:hover:bg-[#19352b]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {topic.shortLabelHe}
                <span className="opacity-75 font-mono tabular-nums">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Color-Coded Breaking Beams Legend */}
        <div className="pt-2.5 border-t border-[#ecefe8] dark:border-[#1c352c] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.85)] animate-pulse" />
            <span>אדום: מבזקים חמים</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
            <span>צהוב: רכילות ובידור</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
            <span>כחול: כלכלה ושווקים</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-violet-500 shadow-[0_0_8px_rgba(139,92,246,0.8)]" />
            <span>סגול: הייטק וחדשנות</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-fuchsia-500 shadow-[0_0_8px_rgba(217,70,239,0.8)]" />
            <span>ורוד: מוזיקה וסלבס</span>
          </span>
        </div>

        {/* Weekly Parasha Compact Strip on Mixed Front Page */}
        {activeTopic === 'all' && parasha && (
          <div className="pt-3 border-t border-[#ecefe8] dark:border-[#1c352c] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-slate-700 dark:text-slate-300">
              <BookOpen className="w-4 h-4 text-[#c79236] shrink-0" />
              <span className="font-bold text-slate-900 dark:text-white">{parasha.parashaHe}</span>
              <span aria-hidden="true">·</span>
              <span>הדלקת נרות ת״א {parasha.candleLightingTlv}</span>
              <span aria-hidden="true">·</span>
              <span>ירושלים {parasha.candleLightingJlm}</span>
              <span aria-hidden="true">·</span>
              <span>צאת שבת {parasha.havdalahTlv}</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTopic('parasha_barmitzvah')}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0f5e43] dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              למדור פרשת השבוע ובר מצווה
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* ── MAIN EDITORIAL CONTENT ── */}
      {loadingRss ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="rounded-2xl border border-[#e2e5dc] dark:border-[#1c352c] bg-white dark:bg-[#0f1f1a] overflow-hidden animate-pulse"
            >
              <div className="aspect-[16/10] bg-slate-200 dark:bg-[#162d25]" />
              <div className="p-4 space-y-2.5">
                <div className="h-3 w-24 bg-slate-200 dark:bg-[#162d25] rounded" />
                <div className="h-4 w-5/6 bg-slate-200 dark:bg-[#162d25] rounded" />
                <div className="h-3 w-2/3 bg-slate-100 dark:bg-[#132922] rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : activeTopic === 'parasha_barmitzvah' ? (
        <section className="bg-white dark:bg-[#0f1f1a] border border-[#e2e5dc] dark:border-[#1c352c] rounded-2xl p-5 space-y-6">
          <ParashaBarMitzvahStudio
            parasha={parasha}
            onShareParashaToForum={handleShareParashaToForum}
          />
          <div className="pt-2 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              כתבות ומדריכים נוספים על פרשת השבוע ובר מצווה
            </h3>
            <div className="divide-y divide-[#ecefe8] dark:divide-[#1c352c] border border-[#e2e5dc] dark:border-[#1c352c] rounded-2xl overflow-hidden">
              {filteredArticles.map((article) => (
                <ArticleRow
                  key={article.id}
                  article={article}
                  isSaved={savedIds.includes(article.id)}
                  isCopied={copiedArticleId === article.id}
                  onToggleSave={toggleSaveArticle}
                  onCopyLink={copyArticleLink}
                  onShareArticleToForum={onShareArticleToForum}
                />
              ))}
            </div>
          </div>
        </section>
      ) : filteredArticles.length === 0 ? (
        <section className="bg-white dark:bg-[#0f1f1a] border border-[#e2e5dc] dark:border-[#1c352c] rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-slate-400 space-y-2">
          <p>לא נמצאו כתבות התואמות לסינון שנבחר.</p>
          <button
            type="button"
            onClick={() => {
              setActiveSource('all');
              setNewsSearch('');
              setActiveTopic('all');
            }}
            className="text-xs font-bold text-[#0f5e43] dark:text-emerald-400 hover:underline"
          >
            אפס סינון והצג את כל המדורים
          </button>
        </section>
      ) : activeTopic === 'all' && viewMode === 'desks' ? (
        <div className="space-y-6">
          {/* 1. FEATURED SPLIT HERO CARD (50% Photo / 50% Editorial Lead) */}
          {leadArticle && (() => {
            const leadBeam = getArticleBeamStyle(leadArticle, true);
            const isLeadCopied = copiedArticleId === leadArticle.id;
            return (
              <article className="bg-white dark:bg-[#0f1f1a] border border-[#e2e5dc] dark:border-[#1c352c] rounded-2xl overflow-hidden shadow-sm">
                <div className={`h-1.5 w-full ${leadBeam.beamClass}`} />
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  <div className="lg:col-span-6 relative min-h-[240px] lg:min-h-[310px] overflow-hidden bg-[#0c261d]">
                    <img
                      src={getArticleEditorialPhoto(leadArticle, 0)}
                      alt={leadArticle.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15" />
                    <span className={`absolute top-3.5 right-3.5 px-3 py-1 rounded-full ${leadBeam.badgeClass} text-[11px] font-extrabold shadow-md inline-flex items-center gap-1.5`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                      מבזק חם
                    </span>
                    <span className="absolute bottom-3.5 right-3.5 px-2.5 py-1 rounded-lg bg-black/65 backdrop-blur-sm text-white text-[11px] font-semibold">
                      {leadArticle.sourceName} · {formatHebrewTimeAgo(leadArticle.publishedAt)}
                    </span>
                  </div>

                  <div className="lg:col-span-6 p-5 sm:p-6 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => setActiveTopic(leadArticle.topicId)}
                          className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-[#0f5e43] dark:text-emerald-300 font-bold hover:opacity-85 transition-opacity"
                        >
                          {leadArticle.topicLabelHe}
                        </button>
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          {leadArticle.sourceName} · {formatHebrewTimeAgo(leadArticle.publishedAt)}
                        </span>
                      </div>

                      <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white leading-snug text-balance">
                        <a
                          href={leadArticle.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-[#0f5e43] dark:hover:text-emerald-400 transition-colors"
                        >
                          {leadArticle.title}
                        </a>
                      </h3>

                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                        {leadArticle.summary}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#ecefe8] dark:border-[#1c352c]">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => toggleLikeArticle(leadArticle.id)}
                          className={`h-9 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                            likedIds.includes(leadArticle.id)
                              ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                              : 'bg-[#f4f6f2] dark:bg-[#132922] text-slate-700 dark:text-slate-200 hover:bg-[#e5ebe3] dark:hover:bg-[#19352b]'
                          }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${likedIds.includes(leadArticle.id) ? 'fill-current' : ''}`}
                          />
                          <span className="tabular-nums">
                            {getBaseLikeCount(leadArticle.id) + (likedIds.includes(leadArticle.id) ? 1 : 0)}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleSaveArticle(leadArticle.id)}
                          aria-label="שמור כתבה"
                          title={savedIds.includes(leadArticle.id) ? 'הסר מהשמורים' : 'שמור לקריאה מאוחרת'}
                          className={`h-9 px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold transition-colors ${
                            savedIds.includes(leadArticle.id)
                              ? 'bg-[#c79236]/20 text-[#9a6b1a] dark:text-[#e2b35b]'
                              : 'bg-[#f4f6f2] dark:bg-[#132922] text-slate-600 dark:text-slate-300 hover:bg-[#e5ebe3] dark:hover:bg-[#19352b]'
                          }`}
                        >
                          <Bookmark
                            className={`w-3.5 h-3.5 ${savedIds.includes(leadArticle.id) ? 'fill-current' : ''}`}
                          />
                          <span>{savedIds.includes(leadArticle.id) ? 'שמור' : 'שמור'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => copyArticleLink(leadArticle)}
                          className="h-9 px-3 rounded-xl bg-[#f4f6f2] dark:bg-[#132922] text-slate-700 dark:text-slate-200 hover:bg-[#e5ebe3] dark:hover:bg-[#19352b] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          {isLeadCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>הועתק!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>העתק</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onShareArticleToForum(leadArticle)}
                          className="h-9 px-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/45 text-[#0f5e43] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          שתף בפיד
                        </button>
                      </div>

                      <a
                        href={leadArticle.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-4 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap"
                      >
                        <span>לכתבה המלאה</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            );
          })()}

          {/* 2. 3-COLUMN PHOTO NEWS GRID (Next 6 Stories) */}
          {featuredPhotoCards.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {featuredPhotoCards.map((item, idx) => {
                const isLiked = likedIds.includes(item.id);
                const isSaved = savedIds.includes(item.id);
                const isCopied = copiedArticleId === item.id;
                const likesCount = getBaseLikeCount(item.id) + (isLiked ? 1 : 0);
                const beam = getArticleBeamStyle(item);
                return (
                  <article
                    key={item.id}
                    className="group bg-white dark:bg-[#0f1f1a] border border-[#e2e5dc] dark:border-[#1c352c] rounded-2xl overflow-hidden shadow-sm hover:border-[#0f5e43]/40 dark:hover:border-emerald-500/40 transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <div className={`h-1 w-full ${beam.beamClass}`} />
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block relative aspect-[16/10] overflow-hidden bg-[#0c261d]"
                      >
                        <img
                          src={getArticleEditorialPhoto(item, idx + 1)}
                          alt={item.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                        <span className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full ${beam.badgeClass} text-[10px] font-extrabold shadow-sm inline-flex items-center gap-1`}>
                          {beam.labelHe}
                        </span>
                      </a>

                      <div className="p-4 space-y-2">
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className={`w-2 h-2 rounded-full ${beam.dotClass}`} />
                          <span className="font-bold text-[#0f5e43] dark:text-emerald-400">
                            {item.sourceName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatHebrewTimeAgo(item.publishedAt)}</span>
                        </div>
                        <h4 className="font-display text-[15px] font-extrabold text-slate-950 dark:text-white leading-snug line-clamp-2">
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-[#0f5e43] dark:hover:text-emerald-400 transition-colors"
                          >
                            {item.title}
                          </a>
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                          {item.summary}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 py-2.5 border-t border-[#ecefe8] dark:border-[#1c352c] flex items-center justify-between gap-1.5 text-xs">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => toggleLikeArticle(item.id)}
                          className={`px-2 py-1 rounded-lg inline-flex items-center gap-1 font-semibold transition-colors ${
                            isLiked
                              ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-[#f4f6f2] dark:hover:bg-[#132922]'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                          <span className="tabular-nums">{likesCount}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleSaveArticle(item.id)}
                          aria-label="שמור כתבה"
                          className={`p-1.5 rounded-lg transition-colors ${
                            isSaved
                              ? 'text-[#c79236] bg-[#c79236]/15'
                              : 'text-slate-500 dark:text-slate-400 hover:bg-[#f4f6f2] dark:hover:bg-[#132922]'
                          }`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => copyArticleLink(item)}
                          aria-label="העתק קישור"
                          title="העתק קישור לכתבה"
                          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-[#0f5e43] dark:hover:text-emerald-400 hover:bg-[#f4f6f2] dark:hover:bg-[#132922] transition-colors"
                        >
                          {isCopied ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onShareArticleToForum(item)}
                          className="px-2 py-1 rounded-lg text-slate-600 dark:text-slate-300 hover:text-[#0f5e43] dark:hover:text-emerald-400 hover:bg-[#f4f6f2] dark:hover:bg-[#132922] inline-flex items-center gap-1 font-semibold transition-colors"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          שתף
                        </button>
                      </div>

                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-[#0f5e43] dark:text-emerald-400 hover:underline"
                      >
                        מקור
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* 3. 6 Dedicated Topic Desks Grid */}
          <section className="bg-white dark:bg-[#0f1f1a] border border-[#e2e5dc] dark:border-[#1c352c] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-extrabold text-slate-950 dark:text-white">
                מדורים נפרדים לפי תחום
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                6 שולחנות עריכה פעילים
              </span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {RSS_TOPICS.map((topic) => {
                const Icon = TOPIC_ICONS[topic.id];
                const deskItems = articlesByTopic[topic.id] || [];
                return (
                  <section
                    key={topic.id}
                    className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between bg-slate-50/40 dark:bg-slate-900/30"
                  >
                    <div>
                      <div className={`h-1 w-full bg-gradient-to-l ${TOPIC_DESK_BEAM[topic.id]}`} />
                      <div className="p-4 pb-0">
                        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-800">
                          <div className="flex items-center gap-2 min-w-0">
                            <Icon className={`w-4 h-4 shrink-0 ${topic.accentText}`} />
                            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                              {topic.labelHe}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTopic(topic.id)}
                            className={`inline-flex items-center gap-0.5 text-xs font-semibold hover:underline whitespace-nowrap shrink-0 ${topic.accentText}`}
                          >
                            לכל המדור
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {deskItems.length === 0 ? (
                          <p className="py-6 text-xs text-slate-500 dark:text-slate-400 text-center">
                            אין כתבות תואמות במדור זה עבור המקור שנבחר.
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                            {deskItems.slice(0, 3).map((item) => {
                              const isDeskSaved = savedIds.includes(item.id);
                              const isDeskCopied = copiedArticleId === item.id;
                              return (
                                <article key={item.id} className="py-3 space-y-1.5">
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                                    <span className={`font-semibold ${topic.accentText}`}>
                                      {item.sourceName}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span>{item.categoryHe}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="tabular-nums">
                                      {formatHebrewTimeAgo(item.publishedAt)}
                                    </span>
                                  </div>
                                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                                    <a
                                      href={item.link}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                                    >
                                      {item.title}
                                    </a>
                                  </h4>
                                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                                    {item.summary}
                                  </p>
                                  <div className="flex items-center gap-3 pt-0.5 flex-wrap">
                                    <a
                                      href={item.link}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
                                    >
                                      לכתבה
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => toggleSaveArticle(item.id)}
                                      className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                                        isDeskSaved
                                          ? 'text-[#c79236]'
                                          : 'text-slate-500 dark:text-slate-400 hover:text-[#c79236]'
                                      }`}
                                    >
                                      <Bookmark className={`w-3 h-3 ${isDeskSaved ? 'fill-current' : ''}`} />
                                      {isDeskSaved ? 'שמור' : 'שמור'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => copyArticleLink(item)}
                                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-emerald-600"
                                    >
                                      {isDeskCopied ? (
                                        <>
                                          <Check className="w-3 h-3 text-emerald-600" />
                                          הועתק
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="w-3 h-3" />
                                          העתק
                                        </>
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onShareArticleToForum(item)}
                                      className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                                    >
                                      <Share2 className="w-3 h-3" />
                                      פתח דיון
                                    </button>
                                  </div>
                                </article>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {topic.id === 'parasha_barmitzvah' && parasha && (
                      <div className="mx-4 mb-4 mt-2 pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-600 dark:text-slate-400 truncate">
                          השבת: <strong className="text-slate-900 dark:text-slate-100">{parasha.parashaHe}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTopic('parasha_barmitzvah')}
                          className="text-indigo-700 dark:text-indigo-400 font-semibold hover:underline whitespace-nowrap shrink-0"
                        >
                          מחשבון וצ׳קליסט בר מצווה
                        </button>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        /* Single Topic Desk, Saved Bookmarks, or Chronological Stream */
        <section className="bg-white dark:bg-[#0f1f1a] border border-[#e2e5dc] dark:border-[#1c352c] rounded-2xl overflow-hidden divide-y divide-[#ecefe8] dark:divide-[#1c352c]">
          {filteredArticles.map((article) => (
            <ArticleRow
              key={article.id}
              article={article}
              isSaved={savedIds.includes(article.id)}
              isCopied={copiedArticleId === article.id}
              onToggleSave={toggleSaveArticle}
              onCopyLink={copyArticleLink}
              onShareArticleToForum={onShareArticleToForum}
              onSelectTopic={(t) => setActiveTopic(t)}
            />
          ))}
        </section>
      )}

      {/* Security & IP8 Tools Grid (Below Newsroom) */}
      <div
        ref={securitySectionRef}
        className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch scroll-mt-24"
      >
        {/* VirusTotal / DNS Scanner */}
        <section className="xl:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                סורק קישורים, דומיינים ואבטחה
              </h2>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                DNS · SPF · DMARC · VirusTotal
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              בדיקת תקינות דומיין, אימות דואר, זיהוי פישינג והפניות לפני שנכנסים לקישור.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runSecurityScan(scanInput);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                dir="ltr"
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                placeholder="example.co.il / 8.8.8.8"
                className="w-full h-10 pr-9 pl-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
              />
            </div>
            <button
              type="submit"
              disabled={scanning}
              className="h-10 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              {scanning ? 'סורק...' : 'בדוק עכשיו'}
            </button>
          </form>

          {scanError && (
            <div className="text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl px-3.5 py-2.5 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{scanError}</span>
            </div>
          )}

          {scanResult ? (
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  {scanResult.overallStatus === 'clean' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : scanResult.overallStatus === 'warning' ? (
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                  ) : (
                    <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                  )}
                  <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {scanResult.hostname}
                  </span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {scanResult.overallStatus === 'clean'
                    ? 'סטטוס: תקין'
                    : scanResult.overallStatus === 'warning'
                      ? 'סטטוס: נדרשת זהירות'
                      : 'סטטוס: חשד לסיכון'}
                  {' · '}
                  {scanResult.virusTotalConnected ? 'VirusTotal מחובר' : 'מנוע DNS והיוריסטיקה'}
                </div>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {scanResult.findings.map((finding) => (
                  <div
                    key={finding.engine}
                    className="py-2 flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="font-mono font-medium text-slate-700 dark:text-slate-300 shrink-0">
                      {finding.engine}
                    </span>
                    <span
                      className={`text-left truncate ${
                        finding.status === 'clean'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : finding.status === 'warning'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {finding.detail}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>בדיקות מהירות:</span>
              {['chatfxp.com', 'ynet.co.il', 'calcalist.co.il', '1.1.1.1'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setScanInput(sample);
                    void runSecurityScan(sample);
                  }}
                  className="font-mono underline underline-offset-4 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {sample}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* IP8 Auto-Detection Inspector */}
        <section className="xl:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                זיהוי רשת ומיקום אוטומטי
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                אבחון חיבור רשת, דפדפן ומיקום
              </p>
            </div>
            <button
              type="button"
              onClick={() => void fetchNetwork()}
              aria-label="רענן זיהוי רשת"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loadingNet ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Globe className="w-4 h-4" />
                כתובת IP
              </span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {networkInfo?.ip || 'טוען...'}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                מיקום מזוהה
              </span>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {detectedCity} · {networkInfo?.country || 'IL'}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Laptop className="w-4 h-4" />
                מערכת ודפדפן
              </span>
              <span className="font-mono text-xs text-slate-700 dark:text-slate-300">
                {networkInfo ? `${networkInfo.browser} / ${networkInfo.os}` : '—'}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Shield className="w-4 h-4" />
                מסך ואזור זמן
              </span>
              <span className="font-mono text-xs text-slate-700 dark:text-slate-300 truncate max-w-[190px]">
                {screenInfo}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {gpsCoords
                ? `GPS: ${gpsCoords.lat.toFixed(3)}, ${gpsCoords.lng.toFixed(3)}`
                : 'GPS לא הופעל'}
            </span>
            <button
              type="button"
              onClick={onRequestGps}
              className="px-3.5 py-2 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 transition-colors whitespace-nowrap"
            >
              דייק מיקום GPS
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

function ArticleRow({
  article,
  isSaved = false,
  isCopied = false,
  onToggleSave,
  onCopyLink,
  onShareArticleToForum,
  onSelectTopic,
}: {
  article: RssArticle;
  isSaved?: boolean;
  isCopied?: boolean;
  onToggleSave?: (id: string) => void;
  onCopyLink?: (article: RssArticle) => void;
  onShareArticleToForum: (article: RssArticle) => void;
  onSelectTopic?: (topic: RssTopicId) => void;
}) {
  const topicMeta = RSS_TOPICS.find((t) => t.id === article.topicId);
  const beam = getArticleBeamStyle(article);
  return (
    <article
      className={`p-5 ${beam.sideBorderClass} hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-4`}
    >
      <div className="space-y-1.5 min-w-0">
        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
          <span className={`w-2 h-2 rounded-full shrink-0 ${beam.dotClass}`} />
          {onSelectTopic ? (
            <button
              type="button"
              onClick={() => onSelectTopic(article.topicId)}
              className={`font-semibold hover:underline ${topicMeta?.accentText || 'text-blue-700 dark:text-blue-400'}`}
            >
              {beam.isBreaking ? `מבזק · ${article.topicLabelHe}` : article.topicLabelHe}
            </button>
          ) : (
            <span className={`font-semibold ${topicMeta?.accentText || 'text-blue-700 dark:text-blue-400'}`}>
              {beam.isBreaking ? `מבזק · ${article.topicLabelHe}` : article.topicLabelHe}
            </span>
          )}
          <span aria-hidden="true">·</span>
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {article.sourceName}
          </span>
          <span aria-hidden="true">·</span>
          <span>{article.categoryHe}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatHebrewTimeAgo(article.publishedAt)}</span>
        </div>
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
          <a
            href={article.link}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            {article.title}
          </a>
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
          {article.summary}
        </p>
      </div>

      <div className="flex flex-wrap sm:flex-col items-center sm:items-end gap-2 shrink-0">
        <div className="flex items-center gap-1.5">
          {onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(article.id)}
              aria-label="שמור כתבה"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                isSaved
                  ? 'bg-[#c79236]/20 text-[#9a6b1a] dark:text-[#e2b35b]'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
              <span>{isSaved ? 'שמור' : 'שמור'}</span>
            </button>
          )}
          {onCopyLink && (
            <button
              type="button"
              onClick={() => onCopyLink(article)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              {isCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>הועתק</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>העתק</span>
                </>
              )}
            </button>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <a
            href={article.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
          >
            לכתבה המלאה
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button
            type="button"
            onClick={() => onShareArticleToForum(article)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5" />
            שתף בפיד
          </button>
        </div>
      </div>
    </article>
  );
}
