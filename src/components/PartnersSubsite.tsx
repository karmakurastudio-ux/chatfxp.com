import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Compass,
  Globe2,
  Heart,
  MapPin,
  MessageCircle,
  Plane,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { TRAVEL_DESTINATIONS_AUTOCOMPLETE } from '../data/newSubsitesSeed';
import {
  ISRAEL_CITIES,
  type PortalPost,
  type PostComment,
  type PublicProfile,
} from '../types/portal';
import { formatHebrewTimeAgo } from '../utils/formatters';
import { resolveLocalImageSrc } from '../utils/richContent';
import { ResilientMedia, UserAvatar } from './PortalLogo';
import { GifPickerPopover, LazyGifQuickBar, RichContentRenderer } from './RichContentTools';

interface PartnersSubsiteProps {
  posts: PortalPost[];
  commentsByPost: Record<string, PostComment[]>;
  currentUserUid: string | null;
  myProfile: PublicProfile | null;
  searchQuery: string;
  selectedCity: string;
  onRequestAuth: () => void;
  onCreatePost: (payload: {
    subsite: 'partners';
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
  onStartDirectChat: (targetUid: string, targetName: string, targetAvatar?: string) => void;
  prefillTravelDraft?: {
    destination: string;
    datesLabel: string;
    budgetIls: string;
    title: string;
    body: string;
    city: string;
    nonce: number;
  } | null;
  onConsumePrefill?: () => void;
}

export function PartnersSubsite({
  posts,
  commentsByPost,
  currentUserUid,
  myProfile,
  searchQuery,
  selectedCity,
  onRequestAuth,
  onCreatePost,
  onDeletePost,
  onLikePost,
  onAddComment,
  onStartDirectChat,
  prefillTravelDraft,
  onConsumePrefill,
}: PartnersSubsiteProps) {
  const [scopeFilter, setScopeFilter] = useState<'all' | 'israel' | 'abroad'>('all');
  const [categoryFilter, setCategoryFilter] = useState('הכל');
  const [composerOpen, setComposerOpen] = useState(false);

  // Composer state
  const [category, setCategory] = useState('תאילנד והמזרח');
  const [destination, setDestination] = useState('תאילנד · קופנגן, פוקט ובנגקוק');
  const [datesLabel, setDatesLabel] = useState('חודש הבא · 3 שבועות');
  const [budget, setBudget] = useState('9500');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [city, setCity] = useState(myProfile?.city || selectedCity || 'תל אביב-יפו');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!prefillTravelDraft) return;
    setCategory('תאילנד והמזרח');
    setDestination(prefillTravelDraft.destination);
    setDatesLabel(prefillTravelDraft.datesLabel);
    setBudget(prefillTravelDraft.budgetIls);
    setTitle(prefillTravelDraft.title);
    setBody(prefillTravelDraft.body);
    setCity(prefillTravelDraft.city || myProfile?.city || selectedCity || 'פתח תקווה');
    setComposerOpen(true);
    onConsumePrefill?.();
  }, [prefillTravelDraft, myProfile?.city, selectedCity, onConsumePrefill]);

  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [gifOpenForPost, setGifOpenForPost] = useState<string | null>(null);

  const categories = [
    'הכל',
    'תאילנד והמזרח',
    'דרום ומרכז אמריקה',
    'אירופה ופסטיבלים',
    'טיולים בארץ · צפון ודרום',
    'סופ"ש אילת וסיני',
  ];

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      const isIsrael =
        post.category.includes('בארץ') || post.category.includes('אילת');
      if (scopeFilter === 'israel' && !isIsrael) return false;
      if (scopeFilter === 'abroad' && isIsrael) return false;
      if (categoryFilter !== 'הכל' && post.category !== categoryFilter) return false;
      if (q) {
        const hay = `${post.title} ${post.body} ${post.category} ${post.city} ${post.authorName}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [posts, scopeFilter, categoryFilter, searchQuery]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUserUid) {
      onRequestAuth();
      return;
    }
    if (title.trim().length < 3 || body.trim().length < 5) return;
    setSubmitting(true);
    try {
      const header = `יעד: ${destination.trim() || category} | תאריכים: ${datesLabel.trim() || 'גמיש'} | תקציב משוער: ~${Number(budget || 0).toLocaleString('he-IL')} ₪\n`;
      await onCreatePost({
        subsite: 'partners',
        category,
        title: title.trim().slice(0, 140),
        body: `${header}${body.trim()}`.slice(0, 2500),
        city,
        price: Math.max(0, Number(budget) || 0),
        imageUrl: '',
        isAnonymous: false,
        pollOptions: [],
      });
      setTitle('');
      setBody('');
      setComposerOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (postId: string, overrideText?: string) => {
    if (!currentUserUid) {
      onRequestAuth();
      return;
    }
    const text = (overrideText ?? replyDrafts[postId] ?? '').trim();
    if (!text) return;
    await onAddComment(postId, text, false);
    if (!overrideText) setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    setGifOpenForPost(null);
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-white/92 dark:bg-[#0d1e19]/92 backdrop-blur-md border border-white/65 dark:border-[#1c352c] px-3.5 py-2.5 sm:p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="hidden md:flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <Compass className="w-4 h-4 shrink-0" />
              <span>טיולים בארץ ובחו״ל · נוודים דיגיטליים · טיול אחרי צבא</span>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <Compass className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 md:hidden" />
              <h1 className="text-base sm:text-xl md:text-2xl font-bold text-slate-900 dark:text-slate-100 truncate md:mt-1">
                שותפים לטיולים בארץ ובחו״ל
              </h1>
            </div>
            <p className="hidden md:block text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              מחפשים שותפים לתאילנד, דרום אמריקה, פסטיבלים באירופה או קמפינג סופ״ש בצפון ובאילת? פתחו מודעה ותתחברו בצ׳אט.
            </p>
          </div>
          <button
            type="button"
            onClick={() => (currentUserUid ? setComposerOpen((v) => !v) : onRequestAuth())}
            className="hidden md:inline-flex h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>חפש שותפים לטיול</span>
          </button>
        </div>

        {/* Scope & Category Filter */}
        <div className="mt-2 sm:mt-4 pt-2 sm:pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap sm:justify-between">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setScopeFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                scopeFilter === 'all'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              הכל
            </button>
            <button
              type="button"
              onClick={() => setScopeFilter('abroad')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                scopeFilter === 'abroad'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Plane className="w-3.5 h-3.5" />
              <span>חו״ל והטיול הגדול</span>
            </button>
            <button
              type="button"
              onClick={() => setScopeFilter('israel')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                scopeFilter === 'israel'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Globe2 className="w-3.5 h-3.5" />
              <span>טיולים בארץ</span>
            </button>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-lg text-xs whitespace-nowrap transition-colors ${
                  categoryFilter === cat
                    ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 font-semibold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Composer */}
      {composerOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white dark:bg-[#111827] border border-emerald-300 dark:border-emerald-800 p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              פתיחת קריאה לשותפים לטיול
            </h2>
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            >
              {categories.slice(1).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <div>
              <input
                list="travel-destinations-list"
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="בחרו או הקלידו יעד (תאילנד, אילת, דרום אמריקה)..."
                className="w-full h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              />
              <datalist id="travel-destinations-list">
                {TRAVEL_DESTINATIONS_AUTOCOMPLETE.map((dest) => (
                  <option key={dest} value={dest} />
                ))}
              </datalist>
            </div>

            <input
              type="text"
              value={datesLabel}
              onChange={(e) => setDatesLabel(e.target.value)}
              placeholder="תאריכים / משך הטיול (למשל: אוקטובר 3 שבועות)"
              className="h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            />

            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="תקציב משוער (₪)"
                className="h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              />
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              >
                {ISRAEL_CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    יציאה מ-{c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <input
            type="text"
            required
            maxLength={140}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="כותרת: למשל 'מחפש 2 שותפים/ות לתאילנד לפול מון בנובמבר!'"
            className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
          />

          <textarea
            required
            rows={3}
            maxLength={2000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="ספרו על הוייב של הטיול (חופים, טרקים, מסיבות, כשרות/שבת, גילאים, רכב שכור)..."
            className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 resize-y"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="h-9 px-3.5 rounded-xl text-xs text-slate-600 dark:text-slate-400"
            >
              ביטול
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold"
            >
              {submitting ? 'מפרסם...' : 'פרסם קריאה לשותפים'}
            </button>
          </div>
        </form>
      )}

      {/* Trip Partner Cards */}
      <div className="space-y-3">
        {filteredPosts.map((post) => {
          const isOwner = Boolean(currentUserUid && post.authorId === currentUserUid && !post.isDemo);
          const comments = commentsByPost[post.id] || [];
          const isExpanded = expandedPostId === post.id;
          const imgSrc = resolveLocalImageSrc(post.imageUrl);

          return (
            <article
              key={post.id}
              className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden"
            >
              {imgSrc && (
                <ResilientMedia
                  src={imgSrc}
                  alt={post.title}
                  className="w-full h-52 sm:h-60 object-cover"
                />
              )}
              <div className="ps-4 pe-4 py-3.5 sm:p-5 space-y-2.5 sm:space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="shrink-0 pt-0.5">
                      <UserAvatar src={post.authorAvatar} name={post.authorName} size="sm" />
                    </div>
                    <div className="min-w-0 flex-1 text-right">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {post.authorName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                          {post.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span>{post.city}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatHebrewTimeAgo(post.createdAt)}</span>
                      </div>
                      <h2 className="text-[15px] sm:text-lg font-bold text-slate-900 dark:text-slate-100 mt-1 leading-snug break-words">
                        {post.title}
                      </h2>
                    </div>
                  </div>
                  {post.price > 0 && (
                    <div className="text-left shrink-0">
                      <div className="text-sm font-bold font-mono text-emerald-700 dark:text-emerald-400">
                        ~₪{post.price.toLocaleString('he-IL')}
                      </div>
                      <div className="text-[11px] text-slate-500">תקציב משוער</div>
                    </div>
                  )}
                </div>

                <RichContentRenderer text={post.body} />

                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onLikePost(post.id)}
                      className="h-8 px-2.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
                    >
                      <Heart className="w-3.5 h-3.5 text-rose-500" />
                      <span>{post.likesCount}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedPostId(isExpanded ? null : post.id)}
                      className="h-8 px-2.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>תגובות ({comments.length || post.commentsCount})</span>
                    </button>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => onDeletePost(post.id)}
                        className="h-8 px-2.5 rounded-lg text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>מחק</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onStartDirectChat(post.authorId, post.authorName, post.authorAvatar)
                    }
                    className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>הצטרף לטיול בצ׳אט</span>
                  </button>
                </div>

                {isExpanded && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    {comments.map((c) => (
                      <div
                        key={c.id}
                        className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 space-y-1"
                      >
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <UserAvatar src={c.authorAvatar} name={c.authorName} size="xs" />
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {c.authorName}
                          </span>
                          <span>·</span>
                          <span>{formatHebrewTimeAgo(c.createdAt)}</span>
                        </div>
                        <RichContentRenderer text={c.body} compact />
                      </div>
                    ))}

                    <LazyGifQuickBar
                      onQuickSendGif={(token) => handleSendReply(post.id, token)}
                      onOpenFullPicker={() =>
                        setGifOpenForPost(gifOpenForPost === post.id ? null : post.id)
                      }
                    />
                    {gifOpenForPost === post.id && (
                      <GifPickerPopover
                        onSelectGif={(token) => handleSendReply(post.id, token)}
                        onClose={() => setGifOpenForPost(null)}
                      />
                    )}
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={replyDrafts[post.id] || ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSendReply(post.id);
                          }
                        }}
                        placeholder="מתאים לי! באיזה תאריכים טסים?"
                        className="flex-1 h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => handleSendReply(post.id)}
                        className="h-9 px-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
                      >
                        שלח
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
