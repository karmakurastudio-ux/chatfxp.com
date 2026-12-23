import { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Check,
  Copy,
  Flame,
  Heart,
  MapPin,
  Megaphone,
  MessageCircle,
  Plus,
  Search,
  Send,
  Share2,
  Star,
  Store,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import {
  MEKUSHARIM_PROMOTERS_SEED,
  type MekusharimPromoterPage,
  type PromoterCategory,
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

interface MekusharimSubsiteProps {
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
    subsite: 'mekusharim';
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
  onMessagePromoter: (targetUid: string, targetName: string, prompt?: string) => void;
  onRequireLogin: () => void;
  onNotify: (msg: string) => void;
}

const FAN_CLUBS_STORAGE_KEY = 'chatfxp-mekusharim-fans-v1';
const CUSTOM_PAGES_STORAGE_KEY = 'chatfxp-mekusharim-custom-pages-v1';

const CATEGORIES: readonly ('הכל' | PromoterCategory)[] = [
  'הכל',
  'דילים לאוכל ומסעדות',
  'מבצעי מוצרים וקופונים',
  'יח״צ מסיבות והופעות',
  'אופנה, ביוטי ולייפסטייל',
  'קהל מעריצים ומועדוני אוהדים',
];

function loadStringArray(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadCustomPages(): MekusharimPromoterPage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_PAGES_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as MekusharimPromoterPage[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function MekusharimSubsite({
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
  onMessagePromoter,
  onRequireLogin,
  onNotify,
}: MekusharimSubsiteProps) {
  const [activeTab, setActiveTab] = useState<'promoters' | 'deals' | 'my-fans'>('promoters');
  const [selectedCategory, setSelectedCategory] = useState<'הכל' | PromoterCategory>('הכל');
  const [localSearch, setLocalSearch] = useState('');
  const [joinedFanIds, setJoinedFanIds] = useState<string[]>(() => loadStringArray(FAN_CLUBS_STORAGE_KEY));
  const [customPages, setCustomPages] = useState<MekusharimPromoterPage[]>(loadCustomPages);
  const [copiedCouponId, setCopiedCouponId] = useState<string | null>(null);

  // Publish Deal Composer
  const [dealComposerOpen, setDealComposerOpen] = useState(false);
  const [dealCategory, setDealCategory] = useState<PromoterCategory>('דילים לאוכל ומסעדות');
  const [dealTitle, setDealTitle] = useState('');
  const [dealBody, setDealBody] = useState('');
  const [dealCoupon, setDealCoupon] = useState('');
  const [dealPrice, setDealPrice] = useState('');
  const [dealCity, setDealCity] = useState(detectedCity || 'תל אביב-יפו');
  const [submittingDeal, setSubmittingDeal] = useState(false);

  // Create Promoter Fan Page Modal/Form
  const [pageFormOpen, setPageFormOpen] = useState(false);
  const [pageName, setPageName] = useState('');
  const [pageCategory, setPageCategory] = useState<PromoterCategory>('דילים לאוכל ומסעדות');
  const [pageDeal, setPageDeal] = useState('');
  const [pageCoupon, setPageCoupon] = useState('');
  const [pageBio, setPageBio] = useState('');

  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const effectiveQuery = (localSearch || searchQuery).trim().toLowerCase();

  const allPromoters = useMemo(
    () => [...customPages, ...MEKUSHARIM_PROMOTERS_SEED],
    [customPages],
  );

  const filteredPromoters = useMemo(() => {
    return allPromoters.filter((p) => {
      if (selectedCategory !== 'הכל' && p.category !== selectedCategory) return false;
      if (!effectiveQuery) return true;
      return `${p.nameHe} ${p.handle} ${p.city} ${p.activeDealTitle} ${p.bioHe} ${p.couponCode}`
        .toLowerCase()
        .includes(effectiveQuery);
    });
  }, [allPromoters, selectedCategory, effectiveQuery]);

  const joinedPromoters = useMemo(
    () => allPromoters.filter((p) => joinedFanIds.includes(p.id)),
    [allPromoters, joinedFanIds],
  );

  const dealPosts = useMemo(() => {
    return posts.filter((p) => {
      if (p.subsite !== 'mekusharim') return false;
      if (selectedCategory !== 'הכל' && p.category !== selectedCategory) return false;
      if (!effectiveQuery) return true;
      return `${p.title} ${p.body} ${p.category} ${p.city} ${p.authorName}`
        .toLowerCase()
        .includes(effectiveQuery);
    });
  }, [posts, selectedCategory, effectiveQuery]);

  const toggleJoinFanBase = (page: MekusharimPromoterPage) => {
    setJoinedFanIds((prev) => {
      const joined = prev.includes(page.id);
      const next = joined ? prev.filter((id) => id !== page.id) : [...prev, page.id];
      try {
        window.localStorage.setItem(FAN_CLUBS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      onNotify(
        joined
          ? `עזבת את קהל המעריצים של ${page.nameHe}`
          : `הצטרפת לקהל המעריצים של ${page.nameHe}! תקבל/י קופונים ודילים ראשונים.`,
      );
      return next;
    });
  };

  const handleCopyCoupon = async (pageId: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCouponId(pageId);
      setTimeout(() => setCopiedCouponId(null), 1800);
      onNotify(`קוד הקופון ${code} הועתק ללוח!`);
    } catch {
      onNotify(`קוד הקופון שלך: ${code}`);
    }
  };

  const handleLaunchFanPage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pageName.trim() || !pageDeal.trim()) {
      onNotify('יש להזין שם עמוד / מותג ודיל פתיחה למעריצים.');
      return;
    }
    const cleanHandle = pageName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u0590-\u05ff]+/g, '_')
      .slice(0, 24);
    const created: MekusharimPromoterPage = {
      id: `promo-custom-${Date.now()}`,
      uid: currentUid || 'guest-promoter',
      nameHe: pageName.trim().slice(0, 60),
      handle: cleanHandle || 'promoter_il',
      category: pageCategory,
      city: detectedCity || 'תל אביב-יפו',
      avatarUrl: '',
      verified: Boolean(currentUid),
      fansCount: 1,
      activeDealTitle: pageDeal.trim().slice(0, 140),
      couponCode: (pageCoupon.trim() || 'FANS2026').toUpperCase().slice(0, 20),
      discountLabel: 'הטבת השקה למעריצים',
      bioHe: pageBio.trim() || 'עמוד מקדם חדש במקושרים — מבצעים, השקות וקהל מעריצים ישיר.',
      perksHe: ['קופונים בלעדיים למעריצים', 'עדכוני השקה ראשונים'],
    };
    const next = [created, ...customPages].slice(0, 20);
    setCustomPages(next);
    try {
      window.localStorage.setItem(CUSTOM_PAGES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setJoinedFanIds((prev) => [...prev, created.id]);
    setPageName('');
    setPageDeal('');
    setPageCoupon('');
    setPageBio('');
    setPageFormOpen(false);
    onNotify(`עמוד המעריצים "${created.nameHe}" עלה לאוויר ב-mekusharim.chatfxp.com!`);
  };

  const handlePublishDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid) {
      onRequireLogin();
      return;
    }
    if (dealTitle.trim().length < 2 || dealBody.trim().length < 5) {
      onNotify('יש למלא כותרת ותיאור לדיל / מבצע.');
      return;
    }
    setSubmittingDeal(true);
    try {
      const couponSuffix = dealCoupon.trim() ? `\n\nקוד קופון למקושרים: ${dealCoupon.trim().toUpperCase()}` : '';
      await onCreatePost({
        subsite: 'mekusharim',
        category: dealCategory,
        title: dealTitle.trim().slice(0, VALIDATION_LIMITS.titleMax),
        body: `${dealBody.trim()}${couponSuffix}`.slice(0, VALIDATION_LIMITS.bodyMax),
        city: dealCity,
        price: Math.max(0, Number(dealPrice) || 0),
        imageUrl: '',
        isAnonymous: false,
        pollOptions: [],
      });
      setDealTitle('');
      setDealBody('');
      setDealCoupon('');
      setDealPrice('');
      setDealComposerOpen(false);
      setActiveTab('deals');
      onNotify('הדיל שלך פורסם בלוח המקדמים של mekusharim.chatfxp.com!');
    } finally {
      setSubmittingDeal(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2 text-xs text-orange-600 dark:text-orange-400 font-medium">
              <Megaphone className="w-4 h-4 shrink-0" />
              <span>בהשראת mekusharim.co.il · יח״צ, דילים וקהל מעריצים</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              מקושרים — זירת מקדמים, דילים לאוכל ומוצרים ומועדוני מעריצים
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              עסקים, מסעדות, יחצ״נים ומותגים מקדמים דילים וקופונים ישירות לקהילה, ובונים קהל מעריצים אמיתי שחוזר לכל השקה ומבצע.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPageFormOpen((v) => !v)}
              className="h-9 px-3.5 rounded-xl border border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 text-xs font-semibold hover:bg-orange-100 dark:hover:bg-orange-950/70 transition-colors inline-flex items-center gap-1.5"
            >
              <Store className="w-3.5 h-3.5" />
              <span>פתח עמוד מעריצים / עסק</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!currentUid) {
                  onRequireLogin();
                  return;
                }
                setDealComposerOpen((v) => !v);
              }}
              className="h-9 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>פרסם דיל / קופון</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs & Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setActiveTab('promoters')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === 'promoters'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              מקדמים ומועדוני מעריצים ({filteredPromoters.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('deals')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === 'deals'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              לוח דילים ומבצעים ({dealPosts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('my-fans')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === 'my-fans'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              המעריצים שלי ({joinedPromoters.length})
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="חיפוש מסעדה, קופון, מותג..."
              className="h-8 pr-8 pl-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 w-52"
            />
          </div>
        </div>

        {/* Category Filter Strip */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pt-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                selectedCategory === cat
                  ? 'bg-orange-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Collapsible Promoter Audience Analytics */}
      {authorStatsSummary.totalPosts > 0 && (
        <UserPostStatsCard titleHe="סטטיסטיקות חשיפה למקדמים · מקושרים" summary={authorStatsSummary} />
      )}

      {/* Launch Fan Page Form */}
      {pageFormOpen && (
        <form
          onSubmit={handleLaunchFanPage}
          className="rounded-2xl border border-orange-200 dark:border-orange-900 bg-white dark:bg-[#111827] p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              פתיחת עמוד מקדם ובניית קהל מעריצים ב-mekusharim.chatfxp.com
            </h2>
            <button
              type="button"
              onClick={() => setPageFormOpen(false)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              סגור
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={pageName}
              onChange={(e) => setPageName(e.target.value)}
              placeholder="שם העסק / המסעדה / היוצר / ליין המסיבות"
              className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            />
            <select
              value={pageCategory}
              onChange={(e) => setPageCategory(e.target.value as PromoterCategory)}
              className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            >
              {CATEGORIES.filter((c) => c !== 'הכל').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={pageDeal}
              onChange={(e) => setPageDeal(e.target.value)}
              placeholder="דיל השקה לחברי המועדון (למשל 1+1 / 25% הנחה)"
              className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 sm:col-span-2"
            />
            <input
              type="text"
              value={pageCoupon}
              onChange={(e) => setPageCoupon(e.target.value)}
              placeholder="קוד קופון (למשל VIP20)"
              className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-100"
            />
          </div>
          <textarea
            rows={2}
            value={pageBio}
            onChange={(e) => setPageBio(e.target.value)}
            placeholder="מה מקבלים המעריצים שמצטרפים לעמוד שלך?"
            className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              className="h-9 px-5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold"
            >
              השק עמוד מעריצים עכשיו
            </button>
          </div>
        </form>
      )}

      {/* Publish Deal Composer */}
      {dealComposerOpen && (
        <form
          onSubmit={handlePublishDeal}
          className="rounded-2xl border border-orange-200 dark:border-orange-900 bg-white dark:bg-[#111827] p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              פרסום דיל, מבצע אוכל או מוצר חדש
            </h2>
            <button
              type="button"
              onClick={() => setDealComposerOpen(false)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              סגור
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={dealCategory}
              onChange={(e) => setDealCategory(e.target.value as PromoterCategory)}
              className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            >
              {CATEGORIES.filter((c) => c !== 'הכל').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={dealCity}
              onChange={(e) => setDealCity(e.target.value)}
              className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            >
              {ISRAEL_CITIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="number"
                min={0}
                value={dealPrice}
                onChange={(e) => setDealPrice(e.target.value)}
                placeholder="מחיר ₪"
                className="h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={dealCoupon}
                onChange={(e) => setDealCoupon(e.target.value)}
                placeholder="קוד קופון"
                className="h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
          <input
            type="text"
            maxLength={VALIDATION_LIMITS.titleMax}
            value={dealTitle}
            onChange={(e) => setDealTitle(e.target.value)}
            placeholder="כותרת הדיל (למשל: 2 פיצות שף + קינוח ב-99 ₪ לחברי מקושרים)"
            className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
          />
          <textarea
            rows={3}
            maxLength={VALIDATION_LIMITS.bodyMax}
            value={dealBody}
            onChange={(e) => setDealBody(e.target.value)}
            placeholder="פרטי המבצע, שעות מימוש, סניפים והטבות מיוחדות לחברי מועדון..."
            className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submittingDeal}
              className="h-9 px-5 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white text-xs font-semibold"
            >
              {submittingDeal ? 'מפרסם...' : 'פרסם דיל לקהילה'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 1 & TAB 3: Promoters & Fan Base Pages */}
      {(activeTab === 'promoters' || activeTab === 'my-fans') && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(activeTab === 'promoters' ? filteredPromoters : joinedPromoters).length === 0 ? (
            <div className="md:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-10 text-center space-y-2">
              <Users className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {activeTab === 'my-fans'
                  ? 'עדיין לא הצטרפת למועדוני מעריצים'
                  : 'לא נמצאו עמודי מקדמים בסינון הזה'}
              </p>
            </div>
          ) : (
            (activeTab === 'promoters' ? filteredPromoters : joinedPromoters).map((page) => {
              const isFan = joinedFanIds.includes(page.id);
              const displayFans = page.fansCount + (isFan ? 1 : 0);

              return (
                <article
                  key={page.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <UserAvatar name={page.nameHe} src={page.avatarUrl} size="md" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {page.nameHe}
                            </h3>
                            {page.verified && (
                              <BadgeCheck className="w-4 h-4 text-orange-500 shrink-0" />
                            )}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            @{page.handle} · {page.city} · {page.category}
                          </div>
                        </div>
                      </div>
                      <div className="text-left shrink-0">
                        <div className="text-sm font-extrabold font-mono tabular-nums text-orange-600 dark:text-orange-400">
                          {displayFans.toLocaleString('he-IL')}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">מעריצים</div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {page.bioHe}
                    </p>

                    {/* Active Deal Box */}
                    <div className="p-3 rounded-xl bg-orange-50/70 dark:bg-orange-950/30 border border-orange-200/70 dark:border-orange-900/60 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-orange-800 dark:text-orange-300 inline-flex items-center gap-1">
                          <Flame className="w-3.5 h-3.5" />
                          {page.discountLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleCopyCoupon(page.id, page.couponCode)}
                          className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-900 border border-orange-300 dark:border-orange-800 px-2 py-0.5 rounded-md hover:border-orange-500"
                        >
                          {copiedCouponId === page.id ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3 text-orange-500" />
                          )}
                          <span>{page.couponCode}</span>
                        </button>
                      </div>
                      <p className="text-xs font-medium text-slate-800 dark:text-slate-100">
                        {page.activeDealTitle}
                      </p>
                    </div>

                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      הטבות קהל המעריצים: {page.perksHe.join(' · ')}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleJoinFanBase(page)}
                      className={`h-8 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        isFan
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                          : 'bg-orange-600 hover:bg-orange-700 text-white'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${isFan ? 'fill-current' : ''}`} />
                      <span>{isFan ? 'חבר בקהל המעריצים ✓' : 'הצטרף לקהל המעריצים'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (!currentUid) {
                          onRequireLogin();
                          return;
                        }
                        onMessagePromoter(
                          page.uid,
                          page.nameHe,
                          `היי ${page.nameHe}, ראיתי את הדיל שלכם ב-mekusharim.chatfxp.com (${page.couponCode}) — אשמח לפרטים!`,
                        );
                      }}
                      className="h-8 px-3 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>צור קשר / שיתוף פעולה</span>
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: Live Promoted Deals Feed with Post View Counter & Audience Stats */}
      {activeTab === 'deals' && (
        <div className="space-y-4">
          {dealPosts.map((post) => {
            const isLiked = likedIds.has(post.id);
            const postComments = commentsByPost[post.id] || [];
            const isExpanded = expandedPostId === post.id;
            const canDelete = Boolean(currentUid && (currentUid === post.authorId || isAdmin));

            return (
              <article
                key={post.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden"
              >
                <div className="ps-4 pe-4 py-3.5 sm:p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="shrink-0 pt-0.5">
                        <UserAvatar name={post.authorName} src={post.authorAvatar} size="sm" />
                      </div>
                      <div className="min-w-0 flex-1 text-right">
                        <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {post.authorName}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span>{post.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-0.5">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span>{post.city}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatHebrewTimeAgo(post.createdAt)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {post.price > 0 && (
                        <span className="text-sm font-extrabold font-mono tabular-nums text-orange-600 dark:text-orange-400 inline-flex items-center gap-1">
                          <Tag className="w-3.5 h-3.5" />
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
                        <span>שתף דיל</span>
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
                        placeholder="שאל/י על המבצע או תן/י ביקורת..."
                        className="flex-1 h-8 px-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="submit"
                        className="h-8 px-3 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold inline-flex items-center gap-1"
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
