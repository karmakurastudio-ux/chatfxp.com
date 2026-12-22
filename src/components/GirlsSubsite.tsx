import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  EyeOff,
  Heart,
  Lock,
  LogIn,
  MapPin,
  MessageCircle,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  ISRAEL_CITIES,
  type GirlsPost,
  type MemberGender,
  type PostComment,
  type PublicProfile,
} from '../types/portal';
import { formatHebrewTimeAgo } from '../utils/formatters';
import { UserAvatar } from './PortalLogo';
import { GifPickerPopover, LazyGifQuickBar, RichContentRenderer } from './RichContentTools';

interface GirlsSubsiteProps {
  posts: GirlsPost[];
  commentsByPost: Record<string, PostComment[]>;
  currentUserUid: string | null;
  myProfile: PublicProfile | null;
  isAdmin: boolean;
  canAccess: boolean;
  searchQuery: string;
  selectedCity: string;
  onRequestAuth: () => void;
  onUpdateGender: (gender: MemberGender) => Promise<void>;
  onReturnToForum: () => void;
  onCreateGirlsPost: (payload: {
    category: string;
    title: string;
    body: string;
    city: string;
    isAnonymous: boolean;
  }) => Promise<void>;
  onDeleteGirlsPost: (postId: string) => Promise<void>;
  onLikeGirlsPost: (postId: string) => Promise<void>;
  onAddGirlsComment: (postId: string, body: string, isAnonymous: boolean) => Promise<void>;
}

const GIRLS_CATEGORIES = [
  'הכל',
  'תיכון, צבא וחברות',
  'ביוטי, שיער וסטייל',
  'יחסים ופריקה',
  'טיפים, שופינג והמלצות',
  'שאלה אנונימית לבנות',
] as const;

export function GirlsSubsite({
  posts,
  commentsByPost,
  currentUserUid,
  myProfile,
  isAdmin,
  canAccess,
  searchQuery,
  selectedCity,
  onRequestAuth,
  onUpdateGender,
  onReturnToForum,
  onCreateGirlsPost,
  onDeleteGirlsPost,
  onLikeGirlsPost,
  onAddGirlsComment,
}: GirlsSubsiteProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>('הכל');
  const [composerOpen, setComposerOpen] = useState(false);
  const [savingGender, setSavingGender] = useState(false);

  // Composer state
  const [category, setCategory] = useState<string>('תיכון, צבא וחברות');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [city, setCity] = useState(myProfile?.city || selectedCity || 'תל אביב-יפו');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Replies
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

  // STRICT GATE 1: Must be signed in
  if (!currentUserUid) {
    return (
      <section className="rounded-3xl bg-gradient-to-br from-pink-50 via-rose-50 to-fuchsia-50 dark:from-pink-950/40 dark:via-rose-950/30 dark:to-slate-950 border border-pink-200 dark:border-pink-900/70 p-6 sm:p-10 text-center max-w-xl mx-auto space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-pink-500 to-rose-500 text-white flex items-center justify-center shadow-md">
          <Lock className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-pink-700 dark:text-pink-300">
            girls.chatfxp.com · מרחב סגור לנשים ונערות בלבד
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-pink-50">
            כניסה לבנות בלבד
          </h1>
          <p className="text-sm text-slate-600 dark:text-pink-100/80 leading-relaxed">
            מתחם <strong className="text-pink-700 dark:text-pink-300">girls.chatfxp.com</strong> סגור ומאובטח ברמת מסד הנתונים, ונגיש אך ורק למשתמשות מחוברות שהגדירו מין כנקבה (או להנהלת המערכת).
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={onRequestAuth}
            className="h-10 px-5 rounded-xl bg-gradient-to-l from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm"
          >
            <LogIn className="w-4 h-4" />
            <span>התחברי עם Google כדי להיכנס</span>
          </button>
          <button
            type="button"
            onClick={onReturnToForum}
            className="h-10 px-4 rounded-xl border border-pink-200 dark:border-pink-800 bg-white/80 dark:bg-slate-900 text-slate-700 dark:text-pink-200 text-sm font-medium inline-flex items-center gap-1.5"
          >
            <ArrowRight className="w-4 h-4" />
            <span>חזרה לפורומים</span>
          </button>
        </div>
      </section>
    );
  }

  // STRICT GATE 2: Signed in, not admin, and gender not yet chosen -> let them set gender once
  const currentGender: MemberGender = myProfile?.gender || 'unspecified';
  if (!canAccess && currentGender === 'unspecified') {
    const handlePickGender = async (g: MemberGender) => {
      setSavingGender(true);
      try {
        await onUpdateGender(g);
      } finally {
        setSavingGender(false);
      }
    };

    return (
      <section className="rounded-3xl bg-gradient-to-br from-pink-50 via-rose-50 to-white dark:from-pink-950/35 dark:via-rose-950/25 dark:to-slate-950 border border-pink-200 dark:border-pink-900/70 p-6 sm:p-8 text-center max-w-xl mx-auto space-y-4">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-pink-500/15 text-pink-600 dark:text-pink-300 flex items-center justify-center">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <div className="text-xs font-mono text-pink-700 dark:text-pink-300">
            אימות פרופיל לפני כניסה · girls.chatfxp.com
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-pink-50">
            השלימו את הגדרת המין בפרופיל שלכם
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-pink-100/80">
            מתחם הבנות פתוח לנשים ונערות בלבד. בחרו את המין שלכם כדי שנשמור אותו בפרופיל האישי:
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          <button
            type="button"
            disabled={savingGender}
            onClick={() => handlePickGender('female')}
            className="h-11 rounded-xl bg-gradient-to-l from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-sm font-semibold disabled:opacity-50"
          >
            נקבה (כניסה לבנות)
          </button>
          <button
            type="button"
            disabled={savingGender}
            onClick={() => handlePickGender('male')}
            className="h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            זכר
          </button>
          <button
            type="button"
            disabled={savingGender}
            onClick={() => handlePickGender('other')}
            className="h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            אחר
          </button>
        </div>
      </section>
    );
  }

  // STRICT GATE 3: Signed in as male/other and not admin -> Respectful Access Denied
  if (!canAccess) {
    return (
      <section className="rounded-3xl bg-rose-50/70 dark:bg-rose-950/30 border border-pink-200 dark:border-pink-900/70 p-6 sm:p-10 text-center max-w-xl mx-auto space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-pink-100 dark:bg-pink-900/50 text-pink-700 dark:text-pink-300 flex items-center justify-center">
          <Lock className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-pink-700 dark:text-pink-300">
            girls.chatfxp.com · גישה מוגבלת
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-pink-50">
            המתחם פתוח לנשים ונערות בלבד
          </h1>
          <p className="text-sm text-slate-600 dark:text-pink-100/80">
            הפרופיל שלך מוגדר כרגע כ-{currentGender === 'male' ? 'זכר' : 'אחר'}. כדי לשמור על פרטיות המשתמשות, הגישה לפוסטים ולדיונים ב-girls.chatfxp.com זמינה רק לחברות ממין נקבה ולהנהלת המערכת.
          </p>
        </div>
        <div className="pt-1">
          <button
            type="button"
            onClick={onReturnToForum}
            className="h-10 px-5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold inline-flex items-center gap-2"
          >
            <ArrowRight className="w-4 h-4" />
            <span>חזרה לפורומים הכלליים</span>
          </button>
        </div>
      </section>
    );
  }

  // AUTHORIZED (Female or Admin): Full Pinkish Girls Community
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || body.trim().length < 5) return;
    setSubmitting(true);
    try {
      await onCreateGirlsPost({
        category,
        title: title.trim().slice(0, 140),
        body: body.trim().slice(0, 2500),
        city,
        isAnonymous,
      });
      setTitle('');
      setBody('');
      setIsAnonymous(false);
      setComposerOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (postId: string, overrideText?: string) => {
    const text = (overrideText ?? replyDrafts[postId] ?? '').trim();
    if (!text) return;
    await onAddGirlsComment(postId, text, Boolean(replyAnon[postId]));
    if (!overrideText) setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    setGifOpenForPost(null);
  };

  return (
    <div className="space-y-4">
      {/* Pinkish Girls Lounge Header */}
      <section className="rounded-3xl bg-gradient-to-br from-pink-50 via-rose-50/90 to-fuchsia-50/80 dark:from-pink-950/50 dark:via-rose-950/35 dark:to-slate-950 border border-pink-200/90 dark:border-pink-900/70 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-pink-700 dark:text-pink-300">
              <Sparkles className="w-4 h-4" />
              <span>
                מרחב סגור ומאובטח לבנות בלבד
                {isAdmin ? ' · גישת מנהל מערכת' : ''}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-pink-50 mt-1">
              מתחם הבנות של chatfxp
            </h1>
            <p className="text-xs sm:text-sm text-rose-900/75 dark:text-pink-100/80 mt-0.5">
              שיחות בנות, תיכון וצבא, ביוטי וסטייל, שופינג ופריקה אנונימית — במקום ורוד, נעים ופרטי רק לנו.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setComposerOpen((v) => !v)}
            className="h-9 px-4 rounded-xl bg-gradient-to-l from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>פתחי פוסט חדש</span>
          </button>
        </div>

        {/* Pinkish Category Bar */}
        <div className="mt-4 pt-3 border-t border-pink-200/70 dark:border-pink-900/60 flex items-center gap-1 overflow-x-auto no-scrollbar">
          {GIRLS_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                categoryFilter === cat
                  ? 'bg-pink-600 text-white font-semibold'
                  : 'text-rose-900/75 dark:text-pink-200 hover:bg-pink-100/80 dark:hover:bg-pink-950/60'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Girls Composer */}
      {composerOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-pink-50/60 dark:bg-pink-950/30 border border-pink-300 dark:border-pink-800 p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-rose-950 dark:text-pink-50">
              פוסט חדש במתחם הבנות (גלוי לבנות בלבד)
            </h2>
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="p-1 text-pink-600 hover:text-pink-800 dark:text-pink-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-pink-200 dark:border-pink-900 text-xs text-slate-900 dark:text-pink-50"
            >
              {GIRLS_CATEGORIES.slice(1).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-pink-200 dark:border-pink-900 text-xs text-slate-900 dark:text-pink-50"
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
            placeholder="כותרת הפוסט או השאלה לבנות..."
            className="w-full h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-pink-200 dark:border-pink-900 text-sm text-slate-900 dark:text-pink-50"
          />

          <textarea
            required
            rows={3}
            maxLength={2200}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="שתפי בביטחון — רק חברות מאומתות רואות את המתחם הזה..."
            className="w-full p-3 rounded-xl bg-white dark:bg-slate-900 border border-pink-200 dark:border-pink-900 text-sm text-slate-900 dark:text-pink-50 resize-y"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-rose-900 dark:text-pink-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="rounded border-pink-300 text-pink-600 focus:ring-pink-500"
              />
              <EyeOff className="w-3.5 h-3.5 text-pink-600" />
              <span>פרסמי כאנונימית</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="h-9 px-3 rounded-xl text-xs text-rose-700 dark:text-pink-300"
              >
                ביטול
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="h-9 px-4 rounded-xl bg-gradient-to-l from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-xs sm:text-sm font-semibold disabled:opacity-50"
              >
                {submitting ? 'מפרסמת...' : 'פרסמי לבנות'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Pinkish Girls Feed */}
      <div className="space-y-3">
        {filteredPosts.map((post) => {
          const isOwner = Boolean(currentUserUid && (post.authorId === currentUserUid || isAdmin) && !post.isDemo);
          const comments = commentsByPost[post.id] || [];
          const isExpanded = expandedPostId === post.id;
          const displayName = post.isAnonymous ? 'בת קהילה אנונימית' : post.authorName;

          return (
            <article
              key={post.id}
              className="rounded-2xl bg-white dark:bg-[#19111a] border border-pink-200/80 dark:border-pink-900/60 p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-center gap-2.5">
                <UserAvatar
                  src={post.isAnonymous ? '' : post.authorAvatar}
                  name={displayName}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-rose-800/70 dark:text-pink-200/70">
                    <span className="font-semibold text-slate-900 dark:text-pink-50">
                      {displayName}
                    </span>
                    <span>·</span>
                    <span className="font-semibold text-pink-600 dark:text-pink-400">
                      {post.category}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-0.5">
                      <MapPin className="w-3 h-3" />
                      {post.city}
                    </span>
                    <span>·</span>
                    <span>{formatHebrewTimeAgo(post.createdAt)}</span>
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-pink-50 mt-1">
                    {post.title}
                  </h2>
                </div>
              </div>

              <RichContentRenderer text={post.body} />

              <div className="pt-2.5 border-t border-pink-100 dark:border-pink-950/70 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onLikeGirlsPost(post.id)}
                    className="h-8 px-2.5 rounded-lg text-xs font-medium text-rose-700 dark:text-pink-200 hover:bg-pink-50 dark:hover:bg-pink-950/60 inline-flex items-center gap-1.5"
                  >
                    <Heart className="w-3.5 h-3.5 text-pink-500" />
                    <span>{post.likesCount}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedPostId(isExpanded ? null : post.id)}
                    className="h-8 px-2.5 rounded-lg text-xs font-medium text-rose-700 dark:text-pink-200 hover:bg-pink-50 dark:hover:bg-pink-950/60 inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>תגובות ({comments.length || post.commentsCount})</span>
                  </button>
                </div>

                {isOwner && (
                  <button
                    type="button"
                    onClick={() => onDeleteGirlsPost(post.id)}
                    className="h-8 px-2.5 rounded-lg text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>מחקי</span>
                  </button>
                )}
              </div>

              {isExpanded && (
                <div className="pt-3 border-t border-pink-100 dark:border-pink-950/70 space-y-2.5">
                  {comments.map((c) => (
                    <div
                      key={c.id}
                      className="p-2.5 rounded-xl bg-pink-50/70 dark:bg-pink-950/35 space-y-1"
                    >
                      <div className="flex items-center gap-2 text-xs text-rose-800/70 dark:text-pink-200/70">
                        <UserAvatar
                          src={c.isAnonymous ? '' : c.authorAvatar}
                          name={c.isAnonymous ? 'אנונימית' : c.authorName}
                          size="xs"
                        />
                        <span className="font-semibold text-slate-900 dark:text-pink-50">
                          {c.isAnonymous ? 'בת קהילה אנונימית' : c.authorName}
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
                      placeholder="הגיבי לבנות או שלחי GIF בקליק..."
                      className="flex-1 min-w-[180px] h-9 px-3 rounded-xl bg-pink-50/60 dark:bg-slate-900 border border-pink-200 dark:border-pink-900 text-xs text-slate-900 dark:text-pink-50"
                    />
                    <label className="inline-flex items-center gap-1 text-[11px] text-rose-800/80 dark:text-pink-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(replyAnon[post.id])}
                        onChange={(e) =>
                          setReplyAnon((prev) => ({ ...prev, [post.id]: e.target.checked }))
                        }
                        className="rounded border-pink-300"
                      />
                      אנונימית
                    </label>
                    <button
                      type="button"
                      onClick={() => handleSendReply(post.id)}
                      className="h-9 px-3 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-semibold"
                    >
                      שלחי
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
