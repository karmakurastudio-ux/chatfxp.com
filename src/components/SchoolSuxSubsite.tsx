import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  GraduationCap,
  HelpCircle,
  Loader2,
  MessageCircle,
  NotebookPen,
  RefreshCw,
  Search,
  Send,
  Share2,
  Sparkles,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import {
  SCHOOLSUX_CATALOG_SNAPSHOT,
  type SchoolSuxCatalogPayload,
  type SchoolSuxWorkItem,
} from '../data/schoolSuxSnapshot';
import {
  SUBSITES,
  VALIDATION_LIMITS,
  type PortalPost,
  type PostComment,
} from '../types/portal';
import { formatHebrewTimeAgo } from '../utils/formatters';
import { UserAvatar } from './PortalLogo';

interface SchoolSuxSubsiteProps {
  posts: PortalPost[];
  commentsByPost: Record<string, PostComment[]>;
  likedIds: Set<string>;
  favoriteIds: Set<string>;
  currentUid: string | null;
  isAdmin: boolean;
  searchQuery: string;
  onCreatePost: (payload: {
    subsite: 'schoolsux';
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
  onToggleFavorite: (postId: string) => void;
  onAddComment: (postId: string, body: string, isAnonymous: boolean) => Promise<void>;
  onSharePost: (post: PortalPost) => void | Promise<void>;
  onRequireLogin: () => void;
  onNotify: (msg: string) => void;
}

type SchoolTabMode = 'library' | 'community' | 'upload';

const SAVED_WORKS_KEY = 'chatfxp-schoolsux-saved-v1';
const HELPFUL_WORKS_KEY = 'chatfxp-schoolsux-helpful-v1';

function loadBoolMap(key: string): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

/** Synthesizes unique Bagrut study flashcards & key takeaways from any summary text */
function buildStudyCards(title: string, body: string): Array<{ prompt: string; answer: string }> {
  const paragraphs = body
    .split(/\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 35);
  const cards: Array<{ prompt: string; answer: string }> = [];
  for (let i = 0; i < Math.min(4, paragraphs.length); i++) {
    const text = paragraphs[i];
    const colonIdx = text.indexOf(':');
    if (colonIdx > 4 && colonIdx < 65) {
      cards.push({
        prompt: `הסבר/י את המושג או הסעיף: "${text.slice(0, colonIdx).trim()}"`,
        answer: text.slice(colonIdx + 1).trim().slice(0, 260),
      });
    } else {
      cards.push({
        prompt: `נקודת מפתח #${i + 1} מתוך "${title.slice(0, 48)}" — מה העיקר שחשוב לזכור למבחן?`,
        answer: text.slice(0, 260),
      });
    }
  }
  return cards;
}

export function SchoolSuxSubsite({
  posts,
  commentsByPost,
  likedIds,
  favoriteIds,
  currentUid,
  isAdmin,
  searchQuery,
  onCreatePost,
  onDeletePost,
  onLikePost,
  onToggleFavorite,
  onAddComment,
  onSharePost,
  onRequireLogin,
  onNotify,
}: SchoolSuxSubsiteProps) {
  const subsiteConfig = SUBSITES.find((s) => s.id === 'schoolsux') || SUBSITES[0];
  const [tabMode, setTabMode] = useState<SchoolTabMode>('library');

  // Swallowed SchoolSucks live catalog + instant snapshot
  const [catalog, setCatalog] = useState<SchoolSuxCatalogPayload>(SCHOOLSUX_CATALOG_SNAPSHOT);
  const [syncing, setSyncing] = useState(false);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number>(0);
  const [onlyBookReports, setOnlyBookReports] = useState(false);
  const [localSearch, setLocalSearch] = useState('');

  // Unique Reading & Flashcard Study Room for swallowed library items
  const [activeWork, setActiveWork] = useState<SchoolSuxWorkItem | null>(null);
  const [fullWorkText, setFullWorkText] = useState<string>('');
  const [loadingFullWork, setLoadingFullWork] = useState(false);
  const [showQuizMode, setShowQuizMode] = useState(false);
  const [revealedCards, setRevealedCards] = useState<Record<number, boolean>>({});
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Saved / "הציל לי את הבגרות" local state
  const [savedWorks, setSavedWorks] = useState<Record<string, boolean>>(() =>
    loadBoolMap(SAVED_WORKS_KEY),
  );
  const [helpfulWorks, setHelpfulWorks] = useState<Record<string, boolean>>(() =>
    loadBoolMap(HELPFUL_WORKS_KEY),
  );

  // Student Self-Made Upload Form (saves to Firestore subsite: 'schoolsux')
  const [draftSubject, setDraftSubject] = useState<string>('ספרות ויומני קריאה');
  const [draftGrade, setDraftGrade] = useState<string>('בגרות י״א-י״ב · 5 יח״ל');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftKeyPoints, setDraftKeyPoints] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [draftAnon, setDraftAnon] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Community post reply drafts
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const syncCatalog = async (catId = selectedSubjectId, q = localSearch) => {
    setSyncing(true);
    try {
      const params = new URLSearchParams();
      if (catId > 0) params.set('category', String(catId));
      if (q.trim()) params.set('q', q.trim());
      const res = await fetch(`/api/schoolsux/catalog?${params.toString()}`);
      if (!res.ok) return;
      const json = (await res.json()) as SchoolSuxCatalogPayload & { ok?: boolean };
      if (json.ok && Array.isArray(json.items)) {
        setCatalog(json);
      }
    } catch {
      // keep snapshot gracefully
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    void syncCatalog(0, '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openLibraryWork = async (work: SchoolSuxWorkItem) => {
    setActiveWork(work);
    setFullWorkText(work.previewText || work.excerptHe);
    setShowQuizMode(false);
    setRevealedCards({});
    setLoadingFullWork(true);
    try {
      const res = await fetch(`/api/schoolsux/item/${work.id}`);
      if (res.ok) {
        const json = (await res.json()) as { ok?: boolean; fullText?: string };
        if (json.ok && json.fullText) {
          setFullWorkText(json.fullText);
        }
      }
    } catch {
      // keep previewText
    } finally {
      setLoadingFullWork(false);
    }
  };

  const toggleSaved = (idKey: string) => {
    setSavedWorks((prev) => {
      const next = { ...prev, [idKey]: !prev[idKey] };
      try {
        window.localStorage.setItem(SAVED_WORKS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleHelpful = (idKey: string, title: string) => {
    const nextVal = !helpfulWorks[idKey];
    setHelpfulWorks((prev) => {
      const next = { ...prev, [idKey]: nextVal };
      try {
        window.localStorage.setItem(HELPFUL_WORKS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    if (nextVal) onNotify(`סימנת ש-"${title.slice(0, 32)}" הציל לך את הבגרות!`);
  };

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filteredLibraryItems = useMemo(() => {
    return catalog.items.filter((item) => {
      if (selectedSubjectId > 0 && !item.categoryIds.includes(selectedSubjectId)) return false;
      if (onlyBookReports && !item.isBookReport) return false;
      if (
        combinedQuery &&
        !item.titleHe.toLowerCase().includes(combinedQuery) &&
        !item.subjectHe.toLowerCase().includes(combinedQuery) &&
        !item.excerptHe.toLowerCase().includes(combinedQuery)
      ) {
        return false;
      }
      return true;
    });
  }, [catalog.items, selectedSubjectId, onlyBookReports, combinedQuery]);

  const communityPosts = useMemo(() => {
    return posts.filter((p) => {
      if (p.subsite !== 'schoolsux') return false;
      if (
        combinedQuery &&
        !p.title.toLowerCase().includes(combinedQuery) &&
        !p.body.toLowerCase().includes(combinedQuery) &&
        !p.category.toLowerCase().includes(combinedQuery)
      ) {
        return false;
      }
      return true;
    });
  }, [posts, combinedQuery]);

  const handlePublishStudentWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid) {
      onRequireLogin();
      return;
    }
    const title = draftTitle.trim();
    const body = draftBody.trim();
    if (!title || !body) {
      onNotify('יש למלא כותרת ואת תוכן הסיכום או יומן הקריאה.');
      return;
    }
    const fullText = [
      `רמה / כיתה: ${draftGrade}`,
      draftKeyPoints.trim() ? `נקודות מפתח למבחן:\n${draftKeyPoints.trim()}` : '',
      body,
    ]
      .filter(Boolean)
      .join('\n\n')
      .slice(0, VALIDATION_LIMITS.bodyMax);

    setSubmitting(true);
    try {
      await onCreatePost({
        subsite: 'schoolsux',
        category: draftSubject,
        title: title.slice(0, VALIDATION_LIMITS.titleMax),
        body: fullText,
        city: draftGrade,
        price: 0,
        imageUrl: '',
        isAnonymous: draftAnon,
        pollOptions: [],
      });
      setDraftTitle('');
      setDraftKeyPoints('');
      setDraftBody('');
      setDraftAnon(false);
      setTabMode('community');
      onNotify('הסיכום שלך עלה ל-schoolsux.chatfxp.com ויעזור לתלמידים אחרים!');
    } finally {
      setSubmitting(false);
    }
  };

  // Reading & Flashcard Study Room for an ingested summary
  if (activeWork) {
    const cards = buildStudyCards(activeWork.titleHe, fullWorkText || activeWork.previewText);
    const idKey = `lib-${activeWork.id}`;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setActiveWork(null)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            <ArrowRight className="w-4 h-4" />
            חזרה למאגר הסיכומים
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowQuizMode((v) => !v)}
              className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                showQuizMode
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {showQuizMode ? 'חזרה לטקסט המלא' : `כרטיסיות שינון למבחן (${cards.length})`}
            </button>

            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(`${activeWork.titleHe}\n\n${fullWorkText}`);
                setCopiedSummary(true);
                setTimeout(() => setCopiedSummary(false), 1800);
                onNotify('הסיכום הועתק ללוח!');
              }}
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
            >
              {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedSummary ? 'הועתק' : 'העתק סיכום'}
            </button>

            <a
              href={activeWork.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
            >
              מקור
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <article className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 sm:p-7 space-y-5">
          <header className="space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                {activeWork.subjectHe}
              </span>
              {activeWork.isBookReport ? ' · יומן קריאה / Book Report' : ''}
              {' · '}
              {activeWork.readMinutes} דק׳ קריאה
              {' · '}
              {activeWork.wordCount} מילים
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-50 leading-snug">
              {activeWork.titleHe}
            </h1>
          </header>

          {loadingFullWork ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
              <span>טוען את הסיכום המלא ממאגר הלימודים...</span>
            </div>
          ) : showQuizMode ? (
            /* UNIQUE FEATURE: Interactive Bagrut Flashcard Quiz Mode */
            <div className="space-y-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                לחץ/י על כל כרטיסייה כדי לבדוק אם זכרת את התשובה לפני המבחן:
              </div>
              {cards.length === 0 ? (
                <div className="text-xs text-slate-500 py-4">הסיכום קצר מדי ליצירת כרטיסיות אוטומטיות.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {cards.map((card, idx) => {
                    const open = Boolean(revealedCards[idx]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setRevealedCards((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className="text-right p-4 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 hover:border-indigo-400 transition-colors space-y-2"
                      >
                        <div className="text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                          <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{card.prompt}</span>
                        </div>
                        {open ? (
                          <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed pt-1 border-t border-indigo-200/60 dark:border-indigo-800/50">
                            {card.answer}
                          </p>
                        ) : (
                          <div className="text-[11px] text-slate-400">לחץ/י לחשיפת התשובה ←</div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="text-sm sm:text-[15px] leading-8 text-slate-800 dark:text-slate-100 whitespace-pre-line">
              {fullWorkText}
            </div>
          )}

          <footer className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleHelpful(idKey, activeWork.titleHe)}
                className={`h-9 px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  helpfulWorks[idKey]
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-500'
                }`}
              >
                <ThumbsUp className="w-3.5 h-3.5" />
                {helpfulWorks[idKey] ? 'הציל לי את הבגרות!' : 'הציל לי את הבגרות'}
              </button>
              <button
                type="button"
                onClick={() => toggleSaved(idKey)}
                className={`h-9 px-3.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  savedWorks[idKey]
                    ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                {savedWorks[idKey] ? 'שמור במחברת שלי' : 'שמור למחברת'}
              </button>
            </div>
          </footer>
        </article>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Unique Notebook-Style Hero Header */}
      <section className="rounded-2xl bg-gradient-to-l from-indigo-950 via-slate-950 to-slate-900 text-white border border-indigo-900/60 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-300">
              <GraduationCap className="w-4 h-4" />
              <span>מאגר סיכומים, יומני קריאה וכרטיסיות בגרות</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              מחברת הסיכומים של chatfxp
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              {catalog.totalLibraryWorks.toLocaleString('he-IL')}+ עבודות, יומני קריאה (Book Reports) וסיכומי בגרות בכל המקצועות — עם מצב כרטיסיות שינון אוטומטי ובמה לתלמידים לשתף סיכומים שכתבו בעצמם.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTabMode('upload')}
              className="h-9 px-4 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <NotebookPen className="w-3.5 h-3.5" />
              שתף סיכום שכתבת
            </button>
          </div>
        </div>

        {/* Clean Segmented Tabs */}
        <div className="mt-5 pt-3.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setTabMode('library')}
              className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors ${
                tabMode === 'library'
                  ? 'bg-white text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              מאגר העבודות ({catalog.totalLibraryWorks})
            </button>
            <button
              type="button"
              onClick={() => setTabMode('community')}
              className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors ${
                tabMode === 'community'
                  ? 'bg-white text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              סיכומי תלמידים כאן ({communityPosts.length})
            </button>
            <button
              type="button"
              onClick={() => setTabMode('upload')}
              className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors ${
                tabMode === 'upload'
                  ? 'bg-white text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              העלה סיכום / Book Report
            </button>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <a
              href="https://www.schoolsucks.co.il/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-indigo-300 underline inline-flex items-center gap-1"
              dir="ltr"
            >
              schoolsucks.co.il
              <ExternalLink className="w-3 h-3" />
            </a>
            <span>·</span>
            <button
              type="button"
              onClick={() => void syncCatalog(selectedSubjectId, localSearch)}
              disabled={syncing}
              className="inline-flex items-center gap-1 hover:text-white"
            >
              <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin text-indigo-400' : ''}`} />
              {syncing ? 'מסנכרן...' : 'סנכרן חי'}
            </button>
          </div>
        </div>
      </section>

      {/* TAB 1: SWALLOWED SCHOOLSUX LIBRARY + UNIQUE BAGRUT FLASHCARDS */}
      {tabMode === 'library' && (
        <div className="space-y-3.5">
          {/* Search + Book Report Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void syncCatalog(selectedSubjectId, localSearch);
                }}
                placeholder="חפש סיכום, ספר, פרק בתנ״ך, היסטוריה או Book Report..."
                className="w-full h-10 pr-9 pl-3 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
            </div>
            <button
              type="button"
              onClick={() => setOnlyBookReports((v) => !v)}
              className={`h-10 px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                onlyBookReports
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              יומני קריאה וספרות
            </button>
            <button
              type="button"
              onClick={() => void syncCatalog(selectedSubjectId, localSearch)}
              className="h-10 px-3.5 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white text-xs font-semibold shrink-0"
            >
              חפש בכל {catalog.totalLibraryWorks} העבודות
            </button>
          </div>

          {/* 18 School Subjects Bar */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedSubjectId(0);
                void syncCatalog(0, localSearch);
              }}
              className={`h-8 px-3 rounded-lg text-xs font-medium border transition-colors ${
                selectedSubjectId === 0
                  ? 'bg-indigo-600 border-indigo-600 text-white font-semibold'
                  : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
              }`}
            >
              כל המקצועות
            </button>
            {catalog.categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedSubjectId(cat.id);
                  void syncCatalog(cat.id, localSearch);
                }}
                className={`h-8 px-3 rounded-lg text-xs font-medium border transition-colors ${
                  selectedSubjectId === cat.id
                    ? 'bg-indigo-600 border-indigo-600 text-white font-semibold'
                    : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                }`}
              >
                {cat.nameHe} ({cat.count})
              </button>
            ))}
          </div>

          {/* Library Cards Grid */}
          {filteredLibraryItems.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                לא נמצאו תוצאות בתצוגה הנוכחית
              </div>
              <button
                type="button"
                onClick={() => void syncCatalog(selectedSubjectId, localSearch)}
                className="h-9 px-4 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
              >
                חפש ישירות בשרת בכל {catalog.totalLibraryWorks} העבודות
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredLibraryItems.map((work) => {
                const idKey = `lib-${work.id}`;
                return (
                  <article
                    key={work.id}
                    className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 p-4 flex flex-col justify-between gap-3 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => void openLibraryWork(work)}
                      className="text-right space-y-1.5"
                    >
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                          {work.subjectHe}
                        </span>
                        {work.isBookReport ? ' · יומן קריאה' : ''}
                        {' · '}
                        {work.readMinutes} דק׳ קריאה
                      </div>
                      <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
                        {work.titleHe}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                        {work.excerptHe}
                      </p>
                    </button>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
                        <button
                          type="button"
                          onClick={() => toggleHelpful(idKey, work.titleHe)}
                          className={`inline-flex items-center gap-1 ${
                            helpfulWorks[idKey]
                              ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                              : 'hover:text-emerald-600'
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          {helpfulWorks[idKey] ? 'הציל אותי' : 'עזר לי'}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleSaved(idKey)}
                          className={`inline-flex items-center gap-1 ${
                            savedWorks[idKey]
                              ? 'text-indigo-600 dark:text-indigo-400 font-semibold'
                              : 'hover:text-indigo-600'
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                          {savedWorks[idKey] ? 'שמור' : 'שמור'}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => void openLibraryWork(work)}
                        className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        קרא + כרטיסיות ←
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: STUDENT-CONTRIBUTED SELF-MADE SUMMARIES (FIRESTORE) */}
      {tabMode === 'community' && (
        <div className="space-y-3">
          {communityPosts.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
              <NotebookPen className="w-8 h-8 mx-auto text-indigo-500" />
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                עדיין לא הועלו סיכומים אישיים של תלמידים כאן
              </div>
              <button
                type="button"
                onClick={() => setTabMode('upload')}
                className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
              >
                היה/י הראשון/ה לשתף סיכום או Book Report!
              </button>
            </div>
          ) : (
            communityPosts.map((post) => {
              const postComments = commentsByPost[post.id] || [];
              const expanded = expandedPostId === post.id;
              const canDelete = Boolean(currentUid && (post.authorId === currentUid || isAdmin) && !post.isDemo);

              return (
                <article
                  key={post.id}
                  className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-2 min-w-0">
                      <UserAvatar
                        src={post.isAnonymous ? '' : post.authorAvatar}
                        name={post.isAnonymous ? 'תלמיד/ה אנונימי/ת' : post.authorName}
                        size="xs"
                      />
                      <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {post.isAnonymous ? 'תלמיד/ה אנונימי/ת' : post.authorName}
                      </span>
                      <span>·</span>
                      <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                        {post.category}
                      </span>
                      <span>·</span>
                      <span>{formatHebrewTimeAgo(post.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void onSharePost(post)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600"
                        title="שתף סיכום"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void onDeletePost(post.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-500"
                          title="מחק"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                    {post.title}
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-7 whitespace-pre-line">
                    {post.body}
                  </p>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-4 text-slate-500 dark:text-slate-400">
                      <button
                        type="button"
                        onClick={() => void onLikePost(post.id)}
                        className={`inline-flex items-center gap-1 ${
                          likedIds.has(post.id) ? 'text-emerald-600 font-semibold' : 'hover:text-emerald-600'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        הציל לי ({post.likesCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedPostId(expanded ? null : post.id)}
                        className="inline-flex items-center gap-1 hover:text-indigo-600"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        שאלות ותגובות ({postComments.length})
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(post.id)}
                      className={`inline-flex items-center gap-1 ${
                        favoriteIds.has(post.id) ? 'text-indigo-600 font-semibold' : 'text-slate-400 hover:text-indigo-600'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      {favoriteIds.has(post.id) ? 'שמור' : 'שמור למחברת'}
                    </button>
                  </div>

                  {expanded && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                      {postComments.map((c) => (
                        <div key={c.id} className="text-xs bg-slate-50 dark:bg-slate-900 rounded-xl p-2.5">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {c.isAnonymous ? 'אנונימי/ת' : c.authorName}
                          </span>
                          <span className="text-slate-400"> · {formatHebrewTimeAgo(c.createdAt)}</span>
                          <p className="text-slate-700 dark:text-slate-300 mt-1">{c.body}</p>
                        </div>
                      ))}
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!currentUid) {
                            onRequireLogin();
                            return;
                          }
                          const txt = (replyDrafts[post.id] || '').trim();
                          if (!txt) return;
                          await onAddComment(post.id, txt, false);
                          setReplyDrafts((prev) => ({ ...prev, [post.id]: '' }));
                        }}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={replyDrafts[post.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                          }
                          placeholder="הוסף שאלה או תודה על הסיכום..."
                          className="flex-1 h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                        />
                        <button
                          type="submit"
                          className="h-9 px-3 rounded-lg bg-indigo-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Send className="w-3 h-3" />
                          שלח
                        </button>
                      </form>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: STUDENT SELF-MADE SUMMARY / BOOK REPORT UPLOAD */}
      {tabMode === 'upload' && (
        <form
          onSubmit={handlePublishStudentWork}
          className="rounded-2xl bg-white dark:bg-[#111827] border border-indigo-200 dark:border-indigo-900/50 p-5 sm:p-6 space-y-4"
        >
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <NotebookPen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              שתף סיכום, יומן קריאה (Book Report) או עבודה שכתבת
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              החומר שתשתף כאן עוזר לתלמידים מכל הארץ לפני בגרויות ומבחנים — ומזכה אותך בפרחי קהילה.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {subsiteConfig.categoriesHe
              .filter((c) => c !== 'הכל')
              .map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setDraftSubject(cat)}
                  className={`h-8 px-3 rounded-lg text-xs font-medium border transition-colors ${
                    draftSubject === cat
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              maxLength={VALIDATION_LIMITS.titleMax}
              placeholder="כותרת (למשל: Book Report - The Giver / סיכום בגרות אזרחות)"
              className="sm:col-span-2 h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-medium"
            />
            <select
              value={draftGrade}
              onChange={(e) => setDraftGrade(e.target.value)}
              aria-label="כיתה / רמת בגרות"
              className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="חטיבה ז׳-ט׳">חטיבה ז׳-ט׳</option>
              <option value="תיכון כיתה י׳">תיכון כיתה י׳</option>
              <option value="בגרות י״א-י״ב · 3 יח״ל">בגרות י״א-י״ב · 3 יח״ל</option>
              <option value="בגרות י״א-י״ב · 4 יח״ל">בגרות י״א-י״ב · 4 יח״ל</option>
              <option value="בגרות י״א-י״ב · 5 יח״ל">בגרות י״א-י״ב · 5 יח״ל</option>
              <option value="אקדמיה / מכינה">אקדמיה / מכינה</option>
            </select>
          </div>

          <textarea
            rows={2}
            value={draftKeyPoints}
            onChange={(e) => setDraftKeyPoints(e.target.value)}
            maxLength={400}
            placeholder="3 נקודות מפתח למבחן (אופציונלי — למשל: מושגים שחייבים לדעת או דמויות מרכזיות בספר)..."
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-xs"
          />

          <textarea
            rows={8}
            value={draftBody}
            onChange={(e) => setDraftBody(e.target.value)}
            maxLength={VALIDATION_LIMITS.bodyMax}
            placeholder="הדבק או כתוב כאן את הסיכום / יומן הקריאה המלא שלך..."
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-3 text-sm leading-7"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={draftAnon}
                onChange={(e) => setDraftAnon(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-600"
              />
              פרסם כתלמיד/ה אנונימי/ת
            </label>
            <button
              type="submit"
              disabled={submitting || !draftTitle.trim() || !draftBody.trim()}
              className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <GraduationCap className="w-4 h-4" />
              {submitting ? 'מפרסם...' : 'פרסם סיכום לקהילה'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
