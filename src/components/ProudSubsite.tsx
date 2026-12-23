import { useMemo, useState, type FormEvent } from 'react';
import {
  ChevronDown,
  ChevronUp,
  EyeOff,
  Heart,
  MapPin,
  MessageCircle,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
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

interface ProudSubsiteProps {
  posts: PortalPost[];
  commentsByPost: Record<string, PostComment[]>;
  currentUserUid: string | null;
  myProfile: PublicProfile | null;
  searchQuery: string;
  selectedCity: string;
  onRequestAuth: () => void;
  onCreatePost: (payload: {
    subsite: 'proud';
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
}

const PROUD_CATEGORIES = [
  'הכל',
  'נוער גאה 14-21',
  'חיילים ומשוחררים גאים',
  'היכרויות וחברים',
  'אירועי גאווה ומסיבות',
  'ייעוץ ותמיכה אנונימית',
] as const;

export function ProudSubsite({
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
}: ProudSubsiteProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>('הכל');
  const [composerOpen, setComposerOpen] = useState(false);
  const [mobileHeroExpanded, setMobileHeroExpanded] = useState(false);

  // Composer state
  const [category, setCategory] = useState<string>('נוער גאה 14-21');
  const [pronouns, setPronouns] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [city, setCity] = useState(myProfile?.city || selectedCity || 'תל אביב-יפו');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyAnon, setReplyAnon] = useState<Record<string, boolean>>({});
  const [gifOpenForPost, setGifOpenForPost] = useState<string | null>(null);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (categoryFilter !== 'הכל' && post.category !== categoryFilter) return false;
      if (q) {
        const hay = `${post.title} ${post.body} ${post.category} ${post.city} ${post.authorName}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [posts, categoryFilter, searchQuery]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUserUid) {
      onRequestAuth();
      return;
    }
    if (title.trim().length < 3 || body.trim().length < 5) return;
    setSubmitting(true);
    try {
      const pronounPrefix = pronouns.trim() ? `כינויים: ${pronouns.trim()}\n` : '';
      await onCreatePost({
        subsite: 'proud',
        category,
        title: title.trim().slice(0, 140),
        body: `${pronounPrefix}${body.trim()}`.slice(0, 2500),
        city,
        price: 0,
        imageUrl: '',
        isAnonymous,
        pollOptions: [],
      });
      setTitle('');
      setBody('');
      setPronouns('');
      setIsAnonymous(false);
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
    await onAddComment(postId, text, Boolean(replyAnon[postId]));
    if (!overrideText) setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    setGifOpenForPost(null);
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Compact Collapsible Mobile Community Header (~64px) / Full Hero on md+ */}
      <section className="rounded-2xl overflow-hidden bg-white/92 dark:bg-[#0d1e19]/92 backdrop-blur-md border border-white/65 dark:border-[#1c352c] shadow-xs">
        {/* Authentic 6-stripe Pride Rainbow Ribbon */}
        <div
          className="h-1.5 w-full bg-gradient-to-l from-red-500 via-amber-400 via-emerald-500 via-sky-500 to-violet-600"
          aria-hidden="true"
        />
        <div className="px-3.5 py-2.5 sm:p-5">
          {/* Header Row: Sleek 1-line on mobile, full hero on md+ */}
          <div className="flex items-center justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <div className="hidden md:flex items-center gap-2 text-xs font-medium text-purple-700 dark:text-purple-300">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>PRIDE & LGBTQ+ COMMUNITY 🏳️‍🌈</span>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-300 shrink-0 md:hidden" />
                <h1 className="text-base sm:text-xl md:text-2xl font-bold text-slate-900 dark:text-slate-100 truncate md:mt-1">
                  קהילת הגאווה
                  <span className="hidden md:inline"> · מרחב בטוח, צבעוני ומקבל</span>
                </h1>
              </div>
              <p
                className={`text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed ${
                  mobileHeroExpanded ? 'block' : 'hidden md:block'
                }`}
              >
                נוער גאה 14–21, חיילים ומשוחררים, אירועי גאווה, היכרויות וחברים, וייעוץ אנונימי מלא בלי שיפוטיות.
              </p>
            </div>

            {/* Mobile Collapsible Description Toggle (Redundant gradient CTA removed on mobile — bottom '+' posts here) */}
            <button
              type="button"
              onClick={() => setMobileHeroExpanded((v) => !v)}
              aria-expanded={mobileHeroExpanded}
              aria-label={mobileHeroExpanded ? 'כווץ פרטי קהילה' : 'הרחב פרטי קהילה'}
              className="md:hidden h-8 px-2.5 rounded-xl bg-slate-100/90 dark:bg-[#132922] text-slate-600 dark:text-slate-300 text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
            >
              <span>{mobileHeroExpanded ? 'פחות' : 'אודות'}</span>
              {mobileHeroExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => (currentUserUid ? setComposerOpen((v) => !v) : onRequestAuth())}
              className="hidden md:inline-flex h-9 px-4 rounded-xl bg-gradient-to-l from-rose-500 via-fuchsia-600 to-indigo-600 hover:opacity-95 text-white text-xs sm:text-sm font-semibold items-center gap-1.5 shrink-0 shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>פוסט חדש בקהילה</span>
            </button>
          </div>

          {/* Horizontal Scrollable Sub-Filter Pills */}
          <div className="mt-2 sm:mt-3.5 pt-2 sm:pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {PROUD_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`h-7 sm:h-8 px-2.5 sm:px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  categoryFilter === cat
                    ? 'bg-gradient-to-l from-rose-500 via-purple-600 to-sky-600 text-white font-semibold'
                    : 'bg-slate-100/80 dark:bg-[#132922] text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1a372d]'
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
          className="rounded-2xl overflow-hidden bg-white dark:bg-[#111827] border border-purple-300 dark:border-purple-800"
        >
          <div className="h-1 w-full bg-gradient-to-l from-red-500 via-amber-400 via-emerald-500 via-sky-500 to-violet-600" />
          <div className="p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                שתפו בקהילת הגאווה
              </h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              >
                {PROUD_CATEGORIES.slice(1).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <input
                type="text"
                maxLength={40}
                value={pronouns}
                onChange={(e) => setPronouns(e.target.value)}
                placeholder="כינויי גוף (אופציונלי: הוא/היא/הם)"
                className="h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              />

              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              >
                {ISRAEL_CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="כותרת הפוסט, שאלה או הזמנה למפגש..."
              className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />

            <textarea
              required
              rows={3}
              maxLength={2200}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="כתבו בחופשיות — אפשר לבחור בפרסום אנונימי מלא למטה..."
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 resize-y"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                />
                <EyeOff className="w-3.5 h-3.5 text-purple-600" />
                <span>פרסם בעילום שם (אנונימי)</span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="h-9 px-3 rounded-xl text-xs text-slate-600 dark:text-slate-400"
                >
                  ביטול
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-9 px-4 rounded-xl bg-gradient-to-l from-rose-500 via-purple-600 to-indigo-600 text-white text-xs sm:text-sm font-semibold disabled:opacity-50"
                >
                  {submitting ? 'מפרסם...' : 'פרסם בגאווה'}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Community Feed */}
      <div className="space-y-3">
        {filteredPosts.map((post) => {
          const isOwner = Boolean(currentUserUid && post.authorId === currentUserUid && !post.isDemo);
          const comments = commentsByPost[post.id] || [];
          const isExpanded = expandedPostId === post.id;
          const imgSrc = resolveLocalImageSrc(post.imageUrl);
          const displayName = post.isAnonymous ? 'חבר/ת קהילה אנונימי/ת' : post.authorName;

          return (
            <article
              key={post.id}
              className="rounded-2xl overflow-hidden bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800"
            >
              <div className="h-1 w-full bg-gradient-to-l from-rose-500 via-amber-400 via-emerald-400 via-sky-500 to-violet-500 opacity-85" />
              {imgSrc && (
                <ResilientMedia
                  src={imgSrc}
                  alt={post.title}
                  className="w-full h-52 sm:h-60 object-cover"
                />
              )}
              <div className="ps-4 pe-4 py-3.5 sm:p-5 space-y-2.5 sm:space-y-3">
                <div className="flex items-start gap-3">
                  <div className="shrink-0 pt-0.5">
                    <UserAvatar
                      src={post.isAnonymous ? '' : post.authorAvatar}
                      name={displayName}
                      size="sm"
                    />
                  </div>
                  <div className="min-w-0 flex-1 text-right">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {displayName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-purple-700 dark:text-purple-300">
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

                  {!post.isAnonymous && (
                    <button
                      type="button"
                      onClick={() =>
                        onStartDirectChat(post.authorId, post.authorName, post.authorAvatar)
                      }
                      className="h-8 px-3 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>הודעה פרטית</span>
                    </button>
                  )}
                </div>

                {isExpanded && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    {comments.map((c) => (
                      <div
                        key={c.id}
                        className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 space-y-1"
                      >
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <UserAvatar
                            src={c.isAnonymous ? '' : c.authorAvatar}
                            name={c.isAnonymous ? 'אנונימי/ת' : c.authorName}
                            size="xs"
                          />
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {c.isAnonymous ? 'חבר/ת קהילה אנונימי/ת' : c.authorName}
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

                    <div className="flex flex-wrap items-center gap-2">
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
                        placeholder="שלחו תגובה תומכת או GIF..."
                        className="flex-1 min-w-[180px] h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                      />
                      <label className="inline-flex items-center gap-1 text-[11px] text-slate-500 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(replyAnon[post.id])}
                          onChange={(e) =>
                            setReplyAnon((prev) => ({ ...prev, [post.id]: e.target.checked }))
                          }
                          className="rounded border-slate-300"
                        />
                        אנונימי
                      </label>
                      <button
                        type="button"
                        onClick={() => handleSendReply(post.id)}
                        className="h-9 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold"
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
