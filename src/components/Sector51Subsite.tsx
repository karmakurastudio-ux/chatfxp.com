import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Cpu,
  ExternalLink,
  Gamepad2,
  Headphones,
  Heart,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  Send,
  Share2,
  Sliders,
  Speaker,
  Star,
  Trash2,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  buildIvoryAffiliateUrl,
  buildKspAffiliateUrl,
  GPU_PRICE_SHOCK_TABLE,
  SECTOR51_CURATED_BUILDS,
  SECTOR51_TOP_PRODUCTS,
  type SectorCategory,
} from '../data/hevreMekusharimSectorSeed';
import type { AuthorAnalyticsSummary } from '../hooks/usePostAnalytics';
import {
  ISRAEL_CITIES,
  VALIDATION_LIMITS,
  type PortalPost,
  type PostComment,
  type PostStat,
} from '../types/portal';
import { formatHebrewTimeAgo, formatShekels } from '../utils/formatters';
import { UserAvatar } from './PortalLogo';
import { PostAnalyticsBadge, UserPostStatsCard } from './PostAnalyticsBadge';
import { GeekTrackersHub, type GeekTrackerTab } from './GeekTrackersHub';

interface Sector51SubsiteProps {
  posts: PortalPost[];
  commentsByPost: Record<string, PostComment[]>;
  likedIds: Set<string>;
  currentUid: string | null;
  isAdmin: boolean;
  detectedCity: string;
  searchQuery: string;
  getPostStat: (post: PortalPost) => PostStat;
  onRecordView: (post: PortalPost) => void;
  authorStatsSummary: AuthorAnalyticsSummary;
  onCreatePost: (payload: {
    subsite: 'sector51';
    category: string;
    title: string;
    body: string;
    city: string;
    price: number;
    imageUrl: string;
    isAnonymous: boolean;
    pollOptions: string[];
  }) => Promise<void>;
  onDeletePost: (postId: string) => Promise<void>;
  onLikePost: (postId: string) => Promise<void>;
  onAddComment: (postId: string, body: string, isAnonymous: boolean) => Promise<void>;
  onSharePost: (post: PortalPost) => void;
  onRequireLogin: () => void;
  onNotify: (msg: string) => void;
  initialRadarTab?: GeekTrackerTab;
  onStartRadarTopic?: (title: string, body: string) => void;
  onOpenChatRoom?: () => void;
  onJoinVoiceHeadset?: () => void;
  onJoinVideoCall?: () => void;
}

export function Sector51Subsite({
  posts,
  commentsByPost,
  likedIds,
  currentUid,
  isAdmin,
  detectedCity,
  searchQuery,
  getPostStat,
  onRecordView,
  authorStatsSummary,
  onCreatePost,
  onDeletePost,
  onLikePost,
  onAddComment,
  onSharePost,
  onRequireLogin,
  onNotify,
  initialRadarTab = 'flights',
  onStartRadarTopic,
  onOpenChatRoom,
  onJoinVoiceHeadset,
  onJoinVideoCall,
}: Sector51SubsiteProps) {
  const [activeTab, setActiveTab] = useState<'specs' | 'gpu-shock' | 'catalog' | 'community'>('specs');
  const [specTrack, setSpecTrack] = useState<'ai-box' | 'headsets' | 'sound' | 'gaming-gpu'>('ai-box');
  const [catalogCat, setCatalogCat] = useState<'all' | SectorCategory>('all');
  const [localSearch, setLocalSearch] = useState('');

  // Community Build Post Composer
  const [composerOpen, setComposerOpen] = useState(false);
  const [postCategory, setPostCategory] = useState('מחשב AI לוקאלי');
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postPrice, setPostPrice] = useState('');
  const [postCity, setPostCity] = useState(detectedCity || 'תל אביב-יפו');
  const [submitting, setSubmitting] = useState(false);

  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const effectiveQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filteredProducts = useMemo(() => {
    return SECTOR51_TOP_PRODUCTS.filter((item) => {
      if (catalogCat !== 'all' && item.category !== catalogCat) return false;
      if (!effectiveQuery) return true;
      return `${item.name} ${item.brand} ${item.categoryHe} ${item.specsHighlightHe}`
        .toLowerCase()
        .includes(effectiveQuery);
    });
  }, [catalogCat, effectiveQuery]);

  const filteredBuilds = useMemo(
    () => SECTOR51_CURATED_BUILDS.filter((b) => b.track === specTrack),
    [specTrack],
  );

  const sectorPosts = useMemo(() => {
    return posts.filter((p) => {
      if (p.subsite !== 'sector51') return false;
      if (!effectiveQuery) return true;
      return `${p.title} ${p.body} ${p.category} ${p.authorName}`
        .toLowerCase()
        .includes(effectiveQuery);
    });
  }, [posts, effectiveQuery]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid) {
      onRequireLogin();
      return;
    }
    if (postTitle.trim().length < 2 || postBody.trim().length < 5) {
      onNotify('יש למלא כותרת ותיאור מפרט או ביקורת חומרה.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreatePost({
        subsite: 'sector51',
        category: postCategory,
        title: postTitle.trim().slice(0, VALIDATION_LIMITS.titleMax),
        body: postBody.trim().slice(0, VALIDATION_LIMITS.bodyMax),
        city: postCity,
        price: Math.max(0, Number(postPrice) || 0),
        imageUrl: '',
        isAnonymous: false,
        pollOptions: [],
      });
      setPostTitle('');
      setPostBody('');
      setPostPrice('');
      setComposerOpen(false);
      setActiveTab('community');
      onNotify('הפוסט עלה לזירת הגיקים והחומרה!');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Live Flight Radar, Naval AIS, Rocket Launch Countdowns, EV Lovers & Gaming Fan Base */}
      <GeekTrackersHub
        initialTab={initialRadarTab}
        onStartTopic={onStartRadarTopic}
        onOpenChatRoom={onOpenChatRoom}
        onJoinVoiceHeadset={onJoinVoiceHeadset}
        onJoinVideoCall={onJoinVideoCall}
      />

      {/* Precision Hardware Lab Header */}
      <section className="rounded-2xl border border-[#e2e5dc] dark:border-[#1c352c] bg-white/95 dark:bg-[#0d1e19]/95 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#0f5e43] dark:text-emerald-400 font-medium">
              <Cpu className="w-4 h-4 shrink-0" />
              <span>מעבדת חומרה, AI לוקאלי, אוזניות וגיימינג</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#8c621b] dark:text-[#e2b35b]">
                השוואת מפרטים חכמה ומדד GPU
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
              זירת חומרה, מחשבי AI ומדד כרטיסי המסך
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              המלצות מפרטים מדויקות למחשב AI מקומי, אוזניות אודיופיל וגיימינג, מערכות סאונד ומעקב אחר מחירי כרטיסי המסך.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={buildKspAffiliateUrl('RTX 5080')}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors inline-flex items-center gap-1.5"
            >
              <span>KSP.co.il</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={buildIvoryAffiliateUrl('RTX 5080')}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors inline-flex items-center gap-1.5"
            >
              <span>Ivory.co.il</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() => {
                if (!currentUid) {
                  onRequireLogin();
                  return;
                }
                setComposerOpen((v) => !v);
              }}
              className="h-9 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>שתף מפרט / התייעצות</span>
            </button>
          </div>
        </div>

        {/* Main Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveTab('specs')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'specs'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              מפרטים מומלצים (AI · סאונד · אוזניות)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('gpu-shock')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'gpu-shock'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              מדד GPU Price Shock
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'catalog'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              מוצרים חדשים · KSP vs Ivory ({filteredProducts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('community')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'community'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              דיוני קהילה ומפרטים ({sectorPosts.length})
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="חיפוש RTX, Audeze, Ollama..."
              className="h-8 pr-8 pl-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 w-48"
            />
          </div>
        </div>
      </section>

      {/* Collapsible Audience Stats */}
      {authorStatsSummary.totalPosts > 0 && (
        <UserPostStatsCard titleHe="סטטיסטיקות חשיפה · סקטור 51" summary={authorStatsSummary} />
      )}

      {/* Community Build Composer */}
      {composerOpen && (
        <form
          onSubmit={handlePublish}
          className="rounded-2xl border border-emerald-300/60 dark:border-emerald-800/55 bg-white/90 dark:bg-[#0b1f19]/92 backdrop-blur-md p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              שיתוף מפרט, ביקורת ציוד או שאלת חומרה בגיימינג וחומרה
            </h2>
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              סגור
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={postCategory}
              onChange={(e) => setPostCategory(e.target.value)}
              className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="מחשב AI לוקאלי">מחשב AI לוקאלי</option>
              <option value="כרטיסי מסך ו-Price Shock">כרטיסי מסך ו-Price Shock</option>
              <option value="אוזניות ואודיופיל">אוזניות ואודיופיל</option>
              <option value="מערכות סאונד ומוניטורים">מערכות סאונד ומוניטורים</option>
              <option value="דילים חדשים · KSP & Ivory">דילים חדשים · KSP &amp; Ivory</option>
            </select>
            <select
              value={postCity}
              onChange={(e) => setPostCity(e.target.value)}
              className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            >
              {ISRAEL_CITIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={0}
              value={postPrice}
              onChange={(e) => setPostPrice(e.target.value)}
              placeholder="תקציב / מחיר ב-₪"
              className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
          <input
            type="text"
            maxLength={VALIDATION_LIMITS.titleMax}
            value={postTitle}
            onChange={(e) => setPostTitle(e.target.value)}
            placeholder="לדוגמה: חוות דעת על מפרט AI לוקאלי ב-8,500 ₪ מ-KSP"
            className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
          />
          <textarea
            rows={3}
            maxLength={VALIDATION_LIMITS.bodyMax}
            value={postBody}
            onChange={(e) => setPostBody(e.target.value)}
            placeholder="פרטו רכיבים, שימוש (גיימינג / Ollama / אודיו), ומחירים שמצאתם ב-KSP או Ivory..."
            className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="h-9 px-5 rounded-xl bg-cyan-600 hover:bg-cyan-700 disabled:opacity-60 text-white text-xs font-semibold"
            >
              {submitting ? 'מפרסם...' : 'פרסם בסקטור 51'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 1: Curated Spec Recommendations (AI Local Box, Headsets, Sound Systems, Gaming GPU) */}
      {activeTab === 'specs' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { id: 'ai-box', label: 'מחשב AI לוקאלי', icon: Cpu },
                { id: 'headsets', label: 'אוזניות גיימינג ואודיו', icon: Headphones },
                { id: 'sound', label: 'מערכות סאונד ו-DAC', icon: Speaker },
                { id: 'gaming-gpu', label: 'גיימינג עוקף Price Shock', icon: Gamepad2 },
              ] as const
            ).map((track) => {
              const Icon = track.icon;
              const active = specTrack === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => setSpecTrack(track.id)}
                  className={`p-3 rounded-xl border text-right transition-colors flex items-center gap-2.5 ${
                    active
                      ? 'border-cyan-500 bg-cyan-50/60 dark:bg-cyan-950/40 text-cyan-900 dark:text-cyan-200'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-300 hover:border-cyan-400'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-600 dark:text-cyan-400' : 'text-slate-400'}`} />
                  <span className="text-xs font-bold leading-tight">{track.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-4">
            {filteredBuilds.map((build) => (
              <article
                key={build.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 max-w-2xl">
                    <div className="text-xs font-semibold text-cyan-700 dark:text-cyan-400">
                      {build.tierHe}
                    </div>
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      {build.titleHe}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {build.summaryHe}
                    </p>
                  </div>

                  <div className="text-left shrink-0 space-y-0.5">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">תקציב משוער</div>
                    <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                      {formatShekels(build.budgetIls)}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">
                      {build.perfMetricLabel}: {build.perfMetricValue}
                    </div>
                  </div>
                </div>

                {/* Parts Breakdown Table with Direct KSP & Ivory Affiliate Links */}
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
                  {build.parts.map((part) => (
                    <div
                      key={part.model}
                      className="px-3.5 py-2.5 bg-slate-50/50 dark:bg-slate-900/40 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="text-slate-500 dark:text-slate-400">{part.roleHe}: </span>
                        <span className="font-bold text-slate-900 dark:text-white">{part.model}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                          ~{formatShekels(part.priceIls)}
                        </span>
                        <a
                          href={buildKspAffiliateUrl(part.searchTerm)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`px-2 py-1 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                            part.storePref === 'KSP'
                              ? 'bg-cyan-600 text-white hover:bg-cyan-700'
                              : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-cyan-500'
                          }`}
                        >
                          <span>KSP</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                        <a
                          href={buildIvoryAffiliateUrl(part.searchTerm)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`px-2 py-1 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                            part.storePref === 'Ivory'
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-500'
                          }`}
                        >
                          <span>Ivory</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/60 rounded-xl p-3">
                  <Zap className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900 dark:text-white">טיפ מעבדה: </strong>
                    {build.proTipHe}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: Gaming Graphics Price Shock Tracker */}
      {activeTab === 'gpu-shock' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
                <AlertTriangle className="w-4 h-4" />
                <span>מדד GPU Price Shock ישראל · מעקב פערי מחיר מול MSRP</span>
              </div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                כמה באמת משלמים היום על כרטיסי מסך ב-KSP ו-Ivory לעומת המחיר הרשמי?
              </h2>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-cyan-600" />
              <span>כולל מדד FPS ב-1440p/4K + מהירות AI לוקאלי</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-2 font-semibold">דגם GPU</th>
                  <th className="py-2.5 px-2 font-semibold">VRAM</th>
                  <th className="py-2.5 px-2 font-semibold">MSRP (₪)</th>
                  <th className="py-2.5 px-2 font-semibold">מחיר שוק (₪)</th>
                  <th className="py-2.5 px-2 font-semibold">Price Shock</th>
                  <th className="py-2.5 px-2 font-semibold">1440p / 4K</th>
                  <th className="py-2.5 px-2 font-semibold">AI מקומי</th>
                  <th className="py-2.5 px-2 font-semibold">בדיקת מלאי</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {GPU_PRICE_SHOCK_TABLE.map((row) => (
                  <tr key={row.model} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                    <td className="py-3 px-2">
                      <div className="font-bold text-slate-900 dark:text-white">{row.model}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 max-w-xs">
                        {row.buyAdviceHe}
                      </div>
                    </td>
                    <td className="py-3 px-2 font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                      {row.vramGb}GB
                    </td>
                    <td className="py-3 px-2 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {formatShekels(row.msrpIls)}
                    </td>
                    <td className="py-3 px-2 font-mono tabular-nums font-extrabold text-slate-900 dark:text-white">
                      {formatShekels(row.streetIls)}
                    </td>
                    <td className="py-3 px-2">
                      <div
                        className={`font-mono tabular-nums font-extrabold ${
                          row.shockPct >= 25
                            ? 'text-rose-600 dark:text-rose-400'
                            : row.shockPct >= 12
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {row.shockPct > 0 ? `+${row.shockPct}%` : `${row.shockPct}%`}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">{row.statusHe}</div>
                    </td>
                    <td className="py-3 px-2 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {row.fps1440p} / {row.fps4k} FPS
                    </td>
                    <td className="py-3 px-2 font-mono tabular-nums text-cyan-700 dark:text-cyan-400 whitespace-nowrap">
                      {row.aiTokensPerSec70b}
                    </td>
                    <td className="py-3 px-2 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <a
                          href={buildKspAffiliateUrl(row.searchTerm)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-cyan-600 hover:text-white text-[11px] font-semibold transition-colors"
                        >
                          KSP
                        </a>
                        <a
                          href={buildIvoryAffiliateUrl(row.searchTerm)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-[11px] font-semibold transition-colors"
                        >
                          Ivory
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: Top New Products Catalog (KSP vs Ivory Affiliate Comparison) */}
      {activeTab === 'catalog' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'all', label: 'כל המוצרים החדשים' },
                  { id: 'gpu', label: 'כרטיסי מסך' },
                  { id: 'ai-box', label: 'מחשבי AI' },
                  { id: 'headset', label: 'אוזניות' },
                  { id: 'sound', label: 'מערכות סאונד' },
                  { id: 'cpu-ssd', label: 'מעבדים ו-NVMe' },
                ] as const
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCatalogCat(c.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    catalogCat === c.id
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
              <Sliders className="w-3.5 h-3.5" />
              <span>השוואת מחיר מהירה · קישורים מוכנים לשותפות KSP &amp; Ivory</span>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredProducts.map((item) => {
              const kspCheaper = item.kspPriceIls <= item.ivoryPriceIls;
              const diff = Math.abs(item.kspPriceIls - item.ivoryPriceIls);

              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>
                        {item.categoryHe} · {item.brand}
                        {item.isNewArrival ? ' · חדש במלאי' : ''}
                      </span>
                      <span className="font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400 inline-flex items-center gap-0.5">
                        <Star className="w-3 h-3 fill-current" />
                        {item.rating}/10
                      </span>
                    </div>

                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                      {item.name}
                    </h3>
                    <p className="text-xs font-mono text-cyan-700 dark:text-cyan-400">
                      {item.specsHighlightHe}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{item.verdictHe}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={buildKspAffiliateUrl(item.kspSearchQuery)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`p-2.5 rounded-xl border text-right transition-colors flex items-center justify-between ${
                          kspCheaper
                            ? 'border-cyan-500 bg-cyan-50/60 dark:bg-cyan-950/40'
                            : 'border-slate-200 dark:border-slate-800 hover:border-cyan-400'
                        }`}
                      >
                        <div>
                          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            KSP.co.il {kspCheaper && diff > 0 ? '· זול יותר' : ''}
                          </div>
                          <div className="text-sm font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                            {formatShekels(item.kspPriceIls)}
                          </div>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                      </a>

                      <a
                        href={buildIvoryAffiliateUrl(item.ivorySearchQuery)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`p-2.5 rounded-xl border text-right transition-colors flex items-center justify-between ${
                          !kspCheaper
                            ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/40'
                            : 'border-slate-200 dark:border-slate-800 hover:border-emerald-400'
                        }`}
                      >
                        <div>
                          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            Ivory.co.il {!kspCheaper && diff > 0 ? '· זול יותר' : ''}
                          </div>
                          <div className="text-sm font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                            {formatShekels(item.ivoryPriceIls)}
                          </div>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: Community Hardware Posts with View Counter & Audience Stats */}
      {activeTab === 'community' && (
        <div className="space-y-4">
          {sectorPosts.map((post) => {
            const isLiked = likedIds.has(post.id);
            const postComments = commentsByPost[post.id] || [];
            const isExpanded = expandedPostId === post.id;
            const canDelete = Boolean(currentUid && (currentUid === post.authorId || isAdmin));

            return (
              <article
                key={post.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden"
              >
                <div className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <UserAvatar name={post.authorName} src={post.authorAvatar} size="sm" />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {post.authorName}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <span>{post.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-0.5">
                            <MapPin className="w-3 h-3" />
                            {post.city}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatHebrewTimeAgo(post.createdAt)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {post.price > 0 && (
                        <span className="text-sm font-extrabold font-mono tabular-nums text-cyan-700 dark:text-cyan-400">
                          {formatShekels(post.price)}
                        </span>
                      )}
                      {canDelete && !post.isDemo && (
                        <button
                          type="button"
                          onClick={() => void onDeletePost(post.id)}
                          className="text-slate-400 hover:text-rose-600 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {post.title}
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {post.body}
                  </p>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void onLikePost(post.id)}
                        className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                          isLiked
                            ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                        <span className="font-mono tabular-nums">{post.likesCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (!isExpanded) onRecordView(post);
                          setExpandedPostId(isExpanded ? null : post.id);
                        }}
                        className="h-8 px-3 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span className="font-mono tabular-nums">{post.commentsCount + postComments.length}</span>
                        <span>תגובות</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSharePost(post)}
                        className="h-8 px-3 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>שתף</span>
                      </button>
                    </div>

                    <PostAnalyticsBadge
                      post={post}
                      stat={getPostStat(post)}
                      onRecordView={onRecordView}
                    />
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    {postComments.map((c) => (
                      <div key={c.id} className="flex items-start gap-2 text-xs">
                        <UserAvatar name={c.authorName} src={c.authorAvatar} size="xs" />
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 flex-1">
                          <span className="font-bold text-slate-900 dark:text-white">{c.authorName}</span>
                          <p className="text-slate-700 dark:text-slate-300 mt-0.5">{c.body}</p>
                        </div>
                      </div>
                    ))}
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const text = (commentDrafts[post.id] || '').trim();
                        if (!text) return;
                        if (!currentUid) {
                          onRequireLogin();
                          return;
                        }
                        await onAddComment(post.id, text, false);
                        setCommentDrafts((prev) => ({ ...prev, [post.id]: '' }));
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={commentDrafts[post.id] || ''}
                        onChange={(e) =>
                          setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        placeholder="הוסף/י תגובה טכנית או הצעת שדרוג למפרט..."
                        className="flex-1 h-8 px-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="submit"
                        className="h-8 px-3 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" />
                        <span>שלח</span>
                      </button>
                    </form>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
