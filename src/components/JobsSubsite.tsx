import { useMemo, useState, type FormEvent } from 'react';
import {
  Briefcase,
  Building2,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  Plus,
  Send,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  ISRAEL_CITIES,
  type PortalPost,
  type PostComment,
  type PublicProfile,
} from '../types/portal';
import { formatHebrewTimeAgo } from '../utils/formatters';
import { UserAvatar } from './PortalLogo';
import { GifPickerPopover, LazyGifQuickBar, RichContentRenderer } from './RichContentTools';

interface JobsSubsiteProps {
  posts: PortalPost[];
  commentsByPost: Record<string, PostComment[]>;
  currentUserUid: string | null;
  myProfile: PublicProfile | null;
  searchQuery: string;
  selectedCity: string;
  onRequestAuth: () => void;
  onCreatePost: (payload: {
    subsite: 'jobs';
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
  onReportPost?: (post: PortalPost) => void;
}

type JobModeFilter = 'all' | 'recruiter' | 'wanted';
type AgeFilter = 'all' | '14-18' | '18-21' | '21+';

export function JobsSubsite({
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
  onReportPost,
}: JobsSubsiteProps) {
  const [modeFilter, setModeFilter] = useState<JobModeFilter>('all');
  const [ageFilter, setAgeFilter] = useState<AgeFilter>('all');
  const [cityFilter, setCityFilter] = useState<string>('הכל');
  const [jobSort, setJobSort] = useState<'newest' | 'wage_desc'>('newest');
  const [composerOpen, setComposerOpen] = useState(false);

  // Composer state
  const [postKind, setPostKind] = useState<'recruiter' | 'wanted'>('recruiter');
  const [jobCategory, setJobCategory] = useState('משרה · נוער 14-18');
  const [ageBand, setAgeBand] = useState('14-18');
  const [shiftType, setShiftType] = useState('משמרות אחה"צ / סופ"ש');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [hourlyWage, setHourlyWage] = useState('42');
  const [city, setCity] = useState(myProfile?.city || selectedCity || 'תל אביב-יפו');
  const [submitting, setSubmitting] = useState(false);

  // Replies state
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [gifOpenForPost, setGifOpenForPost] = useState<string | null>(null);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      const isWanted =
        post.category.includes('Wanted') || post.title.includes('[Wanted]');
      if (modeFilter === 'recruiter' && isWanted) return false;
      if (modeFilter === 'wanted' && !isWanted) return false;

      if (ageFilter === '14-18' && !(`${post.category} ${post.title} ${post.body}`).includes('14-18') && !(`${post.title} ${post.body}`).includes('נוער') && !(`${post.title} ${post.body}`).includes('16') && !(`${post.title} ${post.body}`).includes('17')) {
        return false;
      }
      if (ageFilter === '18-21' && !(`${post.category} ${post.title} ${post.body}`).includes('18-21') && !(`${post.title} ${post.body}`).includes('חייל') && !(`${post.title} ${post.body}`).includes('משוחרר')) {
        return false;
      }
      if (ageFilter === '21+' && !post.category.includes('הייטק') && !post.category.includes('מסעדנות')) {
        return false;
      }

      if (cityFilter !== 'הכל' && post.city !== cityFilter) return false;

      if (q) {
        const hay = `${post.title} ${post.body} ${post.category} ${post.city} ${post.authorName}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    }).sort((a, b) => {
      if (jobSort === 'wage_desc') {
        return (b.price || 0) - (a.price || 0);
      }
      return 0;
    });
  }, [posts, modeFilter, ageFilter, cityFilter, searchQuery, jobSort]);

  const handleOpenComposer = (kind: 'recruiter' | 'wanted') => {
    if (!currentUserUid) {
      onRequestAuth();
      return;
    }
    setPostKind(kind);
    setJobCategory(kind === 'wanted' ? 'Wanted · מחפש/ת עבודה' : 'משרה · נוער 14-18');
    setComposerOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUserUid) {
      onRequestAuth();
      return;
    }
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (cleanTitle.length < 3 || cleanBody.length < 5) return;

    setSubmitting(true);
    try {
      const prefix = postKind === 'wanted' ? '[Wanted] ' : '[מגייס] ';
      const fullTitle = cleanTitle.startsWith('[') ? cleanTitle : `${prefix}${cleanTitle}`;
      const metaHeader =
        postKind === 'wanted'
          ? `סוג מודעה: מחפש עבודה (Wanted) | גילאים: ${ageBand} | זמינות: ${shiftType}\n`
          : `סוג מודעה: משרה ממגייס | גילאים: ${ageBand} | היקף: ${shiftType}\n`;
      await onCreatePost({
        subsite: 'jobs',
        category: postKind === 'wanted' ? 'Wanted · מחפש/ת עבודה' : jobCategory,
        title: fullTitle.slice(0, 140),
        body: `${metaHeader}${cleanBody}`.slice(0, 2500),
        city,
        price: Math.max(0, Number(hourlyWage) || 0),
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
    if (!overrideText) {
      setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    }
    setGifOpenForPost(null);
  };

  return (
    <div className="space-y-4">
      {/* Compact Header Banner on Mobile / Full Hero on md+ */}
      <section className="rounded-2xl bg-white/92 dark:bg-[#0d1e19]/92 backdrop-blur-md border border-white/65 dark:border-[#1c352c] px-3.5 py-2.5 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="hidden md:flex items-center gap-2 text-xs font-medium text-cyan-700 dark:text-cyan-400">
              <Briefcase className="w-4 h-4 shrink-0" />
              <span>נוער 14–18 · חיילים 18–21 · הייטק ועבודה מרחוק</span>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <Briefcase className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0 md:hidden" />
              <h1 className="text-base sm:text-xl md:text-2xl font-bold text-slate-900 dark:text-slate-100 truncate md:mt-1">
                לוח דרושים ומחפשי עבודה
              </h1>
            </div>
            <p className="hidden md:block text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              מגייסים מפרסמים משרות עם שכר שקוף — או פרסמו מודעת Wanted אישית ותנו למעסיקים לפנות אליכם בצ׳אט.
            </p>
          </div>
          <div className="hidden md:flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenComposer('recruiter')}
              className="h-9 px-3.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Building2 className="w-4 h-4" />
              <span>פרסם משרה (מגייס)</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenComposer('wanted')}
              className="h-9 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-cyan-500 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <UserCheck className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>פרסם Wanted (מחפש עבודה)</span>
            </button>
          </div>
        </div>

        {/* Sleek Single-Strip Scrollable Filter & Salary Sort Bar */}
        <div className="mt-2 sm:mt-3.5 pt-2 sm:pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap sm:justify-between">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 dark:bg-slate-900 shrink-0">
            {(
              [
                ['all', 'הכל'],
                ['recruiter', 'משרות ממגייסים'],
                ['wanted', 'מחפשי עבודה (Wanted)'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setModeFilter(key)}
                className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  modeFilter === key
                    ? 'theme-accent-btn shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 sm:flex-wrap">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 dark:bg-slate-900 text-xs shrink-0">
              <button
                type="button"
                onClick={() => setJobSort('newest')}
                className={`h-7 px-2.5 rounded-lg font-medium whitespace-nowrap transition-colors ${
                  jobSort === 'newest'
                    ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-xs font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                חדש
              </button>
              <button
                type="button"
                onClick={() => setJobSort('wage_desc')}
                className={`h-7 px-2.5 rounded-lg font-medium whitespace-nowrap transition-colors ${
                  jobSort === 'wage_desc'
                    ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-xs font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                שכר גבוה (₪)
              </button>
            </div>

            <div className="flex items-center gap-1 text-xs shrink-0">
              {(
                [
                  ['all', 'כל הגילאים'],
                  ['14-18', 'נוער 14–18'],
                  ['18-21', 'חיילים 18–21'],
                  ['21+', '21+'],
                ] as const
              ).map(([ageKey, ageLabel]) => (
                <button
                  key={ageKey}
                  type="button"
                  onClick={() => setAgeFilter(ageKey)}
                  className={`h-8 px-2.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    ageFilter === ageKey
                      ? 'theme-accent-soft font-semibold'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {ageLabel}
                </button>
              ))}
            </div>

            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              aria-label="סינון לפי עיר"
              className="h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 shrink-0"
            >
              <option value="הכל">כל הערים</option>
              {ISRAEL_CITIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Dual Composer (Recruiter OR Wanted) */}
      {composerOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white dark:bg-[#111827] border border-cyan-300 dark:border-cyan-800 p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPostKind('recruiter');
                  setJobCategory('משרה · נוער 14-18');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  postKind === 'recruiter'
                    ? 'bg-cyan-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                אני מגייס · מפרסם משרה
              </button>
              <button
                type="button"
                onClick={() => {
                  setPostKind('wanted');
                  setJobCategory('Wanted · מחפש/ת עבודה');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  postKind === 'wanted'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                אני מחפש עבודה · Wanted
              </button>
            </div>
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              aria-label="סגור טופס"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {postKind === 'recruiter' && (
              <select
                value={jobCategory}
                onChange={(e) => setJobCategory(e.target.value)}
                className="h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="משרה · נוער 14-18">משרה · נוער 14-18</option>
                <option value="משרה · חיילים וצעירים 18-21">משרה · חיילים וצעירים 18-21</option>
                <option value="משרה · מסעדנות, חנויות ואירועים">משרה · מסעדנות, חנויות ואירועים</option>
                <option value="משרה · הייטק ודיגיטל">משרה · הייטק ודיגיטל</option>
              </select>
            )}
            <select
              value={ageBand}
              onChange={(e) => setAgeBand(e.target.value)}
              className="h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="14-18">גילאי 14–18 (תיכון / נוער)</option>
              <option value="18-21">גילאי 18–21 (חיילים / משוחררים)</option>
              <option value="21+">גילאי 21+ / סטודנטים</option>
              <option value="כל הגילאים">מתאים לכל הגילאים</option>
            </select>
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
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={99999}
                value={hourlyWage}
                onChange={(e) => setHourlyWage(e.target.value)}
                placeholder="שכר לשעה (₪)"
                className="w-full h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              />
              <span className="text-xs text-slate-500 whitespace-nowrap">₪ / שעה</span>
            </div>
            <input
              type="text"
              value={shiftType}
              onChange={(e) => setShiftType(e.target.value)}
              placeholder="היקף / משמרות (למשל: אחה״צ גמיש / מהבית)"
              className="sm:col-span-2 h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <input
            type="text"
            required
            maxLength={140}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              postKind === 'wanted'
                ? 'כותרת Wanted: למשל "בן 17 מראשון — מחפש עבודה אחה״צ במחסן/קפה/עריכת וידאו"'
                : 'כותרת משרה: למשל "דרושים בני נוער 16+ לדוכן שייקים בקניון — שכר מעולה"'
            }
            className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
          />

          <textarea
            required
            rows={3}
            maxLength={2000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={
              postKind === 'wanted'
                ? 'ספרו בקצרה על הניסיון שלכם, ימי זמינות, כישורים (אנגלית, עריכה, מכירות, קפה) ומה אתם מחפשים...'
                : 'פרטי התפקיד, תנאים, הכשרה, הטבות ודרישות מינימליות...'
            }
            className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 resize-y"
          />

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="h-9 px-3.5 rounded-xl text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              ביטול
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{submitting ? 'מפרסם...' : 'פרסם עכשיו'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Jobs & Wanted Listings */}
      <div className="space-y-3">
        {filteredPosts.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
            לא נמצאו מודעות בסינון הזה — נסו לשנות עיר או פרסמו את המודעה הראשונה!
          </div>
        ) : (
          filteredPosts.map((post) => {
            const isWanted =
              post.category.includes('Wanted') || post.title.includes('[Wanted]');
            const isOwner = Boolean(currentUserUid && post.authorId === currentUserUid && !post.isDemo);
            const comments = commentsByPost[post.id] || [];
            const isExpanded = expandedPostId === post.id;

            return (
              <article
                key={post.id}
                className={`rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-white/65 dark:border-[#1c352c] border-r-4 shadow-xs hover:shadow-md transition-shadow ps-4 pe-4 py-3.5 sm:p-5 space-y-2.5 sm:space-y-3 ${
                  isWanted ? 'border-r-indigo-500' : 'border-r-cyan-600'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="shrink-0 pt-0.5">
                      <UserAvatar src={post.authorAvatar} name={post.authorName} size="sm" />
                    </div>
                    <div className="min-w-0 flex-1 text-right">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {post.authorName}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold ${
                            isWanted
                              ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                              : 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300'
                          }`}
                        >
                          {isWanted ? 'מחפש עבודה · Wanted' : post.category}
                        </span>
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
                    <div className="text-left shrink-0 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/60 px-2.5 py-1.5">
                      <div className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-300 leading-none">
                        ₪{post.price.toLocaleString('he-IL')}
                      </div>
                      <div className="text-[10px] font-semibold text-emerald-800/75 dark:text-emerald-400/80 mt-0.5">
                        {post.price <= 250 ? 'לשעה / משמרת' : 'לחודש / פרויקט'}
                      </div>
                    </div>
                  )}
                </div>

                <RichContentRenderer text={post.body} />

                {/* Action Footer */}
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
                    {isOwner ? (
                      <button
                        type="button"
                        onClick={() => onDeletePost(post.id)}
                        className="h-8 px-2.5 rounded-lg text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>מחק</span>
                      </button>
                    ) : onReportPost ? (
                      <button
                        type="button"
                        onClick={() => onReportPost(post)}
                        title="דווח או חסום מודעה"
                        aria-label="דווח או חסום מודעה"
                        className="h-8 px-2 rounded-lg text-xs text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1 transition-colors"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">דווח</span>
                      </button>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onStartDirectChat(post.authorId, post.authorName, post.authorAvatar)
                    }
                    className="h-8 px-3 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isWanted ? 'הצע עבודה בצ׳אט' : 'הגש מועמדות בצ׳אט'}</span>
                  </button>
                </div>

                {/* Replies & 1-Click Lazy GIF Bar */}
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
                        placeholder="שאלו שאלה על המשרה או הגיבו עם GIF..."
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
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
