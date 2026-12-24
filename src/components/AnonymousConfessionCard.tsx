import { useState, type FormEvent } from 'react';
import {
  Flag,
  Heart,
  HelpCircle,
  Lightbulb,
  Lock,
  MapPin,
  MessageCircle,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import type { PortalPost } from '../types/portal';
import { formatHebrewTimeAgo } from '../utils/formatters';
import { PostViewStatsPill } from './PostViewStatsPill';

type ConfessionMood = 'confession' | 'dilemma' | 'advice' | 'secret_praise';

interface MoodTheme {
  id: ConfessionMood;
  labelHe: string;
  tagPrefix: string;
  cardClass: string;
  badgeClass: string;
}

const CONFESSION_MOODS: Record<ConfessionMood, MoodTheme> = {
  confession: {
    id: 'confession',
    labelHe: 'וידוי מהלב',
    tagPrefix: 'וידוי',
    cardClass:
      'bg-gradient-to-br from-indigo-50/90 via-white/95 to-purple-50/85 dark:from-[#121a2d]/95 dark:via-[#0d1d1c]/95 dark:to-[#1d1428]/95 border-indigo-200/80 dark:border-indigo-900/60',
    badgeClass:
      'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-800 dark:text-indigo-200 border border-indigo-200/80 dark:border-indigo-800/60',
  },
  dilemma: {
    id: 'dilemma',
    labelHe: 'דילמה אנונימית',
    tagPrefix: 'דילמה',
    cardClass:
      'bg-gradient-to-br from-amber-50/85 via-white/95 to-rose-50/80 dark:from-[#211a10]/95 dark:via-[#0d1e19]/95 dark:to-[#24131a]/95 border-amber-200/80 dark:border-amber-900/50',
    badgeClass:
      'bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200 border border-amber-200/80 dark:border-amber-800/60',
  },
  advice: {
    id: 'advice',
    labelHe: 'התייעצות בטוחה',
    tagPrefix: 'התייעצות',
    cardClass:
      'bg-gradient-to-br from-emerald-50/85 via-white/95 to-teal-50/80 dark:from-[#0e231c]/95 dark:via-[#0d1e19]/95 dark:to-[#0d2224]/95 border-emerald-200/80 dark:border-emerald-900/60',
    badgeClass:
      'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-900 dark:text-emerald-200 border border-emerald-200/80 dark:border-emerald-800/60',
  },
  secret_praise: {
    id: 'secret_praise',
    labelHe: 'פרגון סודי',
    tagPrefix: 'פרגון',
    cardClass:
      'bg-gradient-to-br from-pink-50/85 via-white/95 to-fuchsia-50/80 dark:from-[#241222]/95 dark:via-[#0d1e19]/95 dark:to-[#1f1224]/95 border-pink-200/80 dark:border-pink-900/55',
    badgeClass:
      'bg-pink-100 dark:bg-pink-950/80 text-pink-900 dark:text-pink-200 border border-pink-200/80 dark:border-pink-800/60',
  },
};

function inferConfessionMood(post: PortalPost): MoodTheme {
  const hay = `${post.category} ${post.title} ${post.body}`;
  if (/פרגון|תודה|מאוהב|אהבתי/.test(hay)) return CONFESSION_MOODS.secret_praise;
  if (/וידוי|סוד|לא סיפרתי|מתבייש|מתביישת/.test(hay)) return CONFESSION_MOODS.confession;
  if (/דילמה|מתלבט|מתלבטת|מה לעשות|עזרה/.test(hay)) return CONFESSION_MOODS.dilemma;
  return CONFESSION_MOODS.advice;
}

function anonAliasTag(postId: string): string {
  let hash = 0;
  for (let i = 0; i < postId.length; i += 1) {
    hash = (hash * 31 + postId.charCodeAt(i)) % 9000;
  }
  return `#${1000 + Math.abs(hash)}`;
}

const CONFESSION_REACTS_KEY = 'chatfxp-confession-reacts-v1';

type EmpathyKind = 'hug' | 'relate' | 'tip';

function loadEmpathyState(postId: string): Record<EmpathyKind, boolean> {
  if (typeof window === 'undefined') return { hug: false, relate: false, tip: false };
  try {
    const raw = window.localStorage.getItem(CONFESSION_REACTS_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, Record<EmpathyKind, boolean>>) : {};
    return all[postId] || { hug: false, relate: false, tip: false };
  } catch {
    return { hug: false, relate: false, tip: false };
  }
}

function saveEmpathyState(postId: string, next: Record<EmpathyKind, boolean>) {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(CONFESSION_REACTS_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, Record<EmpathyKind, boolean>>) : {};
    all[postId] = next;
    window.localStorage.setItem(CONFESSION_REACTS_KEY, JSON.stringify(all));
  } catch {
    // ignore storage quota
  }
}

interface AnonymousConfessionCardProps {
  post: PortalPost;
  onOpenPost: (post: PortalPost) => void;
  onSharePost?: (post: PortalPost) => void;
  onReportPost?: (post: PortalPost) => void;
}

export function AnonymousConfessionCard({
  post,
  onOpenPost,
  onSharePost,
  onReportPost,
}: AnonymousConfessionCardProps) {
  const mood = inferConfessionMood(post);
  const alias = anonAliasTag(post.id);
  const [reacts, setReacts] = useState<Record<EmpathyKind, boolean>>(() => loadEmpathyState(post.id));

  const baseSupport = Math.max(3, (post.likesCount || 0) + 2);
  const baseRelate = Math.max(2, Math.floor((post.likesCount || 4) * 0.7) + 1);
  const baseTips = Math.max(1, post.commentsCount || 0);

  const toggleReact = (kind: EmpathyKind) => {
    setReacts((prev) => {
      const next = { ...prev, [kind]: !prev[kind] };
      saveEmpathyState(post.id, next);
      return next;
    });
  };

  return (
    <article
      className={`rounded-2xl border p-4 shadow-xs backdrop-blur-md space-y-3 text-right transition-shadow hover:shadow-md ${mood.cardClass}`}
    >
      {/* Header: Verified Anonymous Shield + Mood Badge + Safety Report */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-xl bg-slate-900/90 dark:bg-white/12 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Lock className="w-4 h-4 text-emerald-300" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-extrabold text-slate-950 dark:text-white inline-flex items-center gap-1">
                <span>אנונימי {alias}</span>
                <ShieldCheck className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
              </span>
              <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${mood.badgeClass}`}>
                {mood.labelHe}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-0.5">
                <MapPin className="w-3 h-3" />
                {post.city || 'ישראל'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatHebrewTimeAgo(post.createdAt)}</span>
            </div>
          </div>
        </div>

        {onReportPost && (
          <button
            type="button"
            onClick={() => onReportPost(post)}
            title="דווח או חסום תוכן"
            aria-label="דווח או חסום תוכן"
            className="h-7 w-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center shrink-0 transition-colors"
          >
            <Flag className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Editorial Quote Body */}
      <button
        type="button"
        onClick={() => onOpenPost(post)}
        className="block w-full text-right space-y-1.5 group"
      >
        <h3 className="font-display text-base sm:text-[17px] font-extrabold text-slate-950 dark:text-white leading-snug break-words group-hover:text-[#0f5e43] dark:group-hover:text-emerald-300 transition-colors">
          ״{post.title}״
        </h3>
        {post.body && (
          <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed line-clamp-3 break-words">
            {post.body}
          </p>
        )}
      </button>

      {/* Empathetic Quick Reactions & Reply Bar */}
      <div className="pt-2.5 border-t border-slate-200/70 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleReact('hug')}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
              reacts.hug
                ? 'bg-rose-600 text-white'
                : 'bg-white/80 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-rose-50 dark:hover:bg-rose-950/40'
            }`}
          >
            <Heart className={`w-3 h-3 ${reacts.hug ? 'fill-current' : ''}`} />
            <span>תמיכה</span>
            <span className="font-mono tabular-nums">{baseSupport + (reacts.hug ? 1 : 0)}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleReact('relate')}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
              reacts.relate
                ? 'bg-indigo-600 text-white'
                : 'bg-white/80 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/40'
            }`}
          >
            <Users className="w-3 h-3" />
            <span>מזדהה</span>
            <span className="font-mono tabular-nums">{baseRelate + (reacts.relate ? 1 : 0)}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenPost(post)}
            className="h-7 px-2.5 rounded-lg text-[11px] font-bold bg-white/80 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 inline-flex items-center gap-1 transition-colors"
          >
            <Lightbulb className="w-3 h-3 text-amber-500" />
            <span>תן עצה</span>
            <span className="font-mono tabular-nums">{baseTips}</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onOpenPost(post)}
            className="h-7 px-2.5 rounded-lg bg-[#0f5e43] hover:bg-[#0b4a34] text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
          >
            <MessageCircle className="w-3 h-3" />
            <span>הגב באנונימיות</span>
          </button>
          {onSharePost && (
            <button
              type="button"
              onClick={() => onSharePost(post)}
              aria-label="שתף וידוי"
              className="h-7 w-7 rounded-lg bg-white/80 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-[#0f5e43] flex items-center justify-center"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
      {/* Subtle RTL Per-Post View Count & Country Breakdown */}
      <div className="pt-1 border-t border-slate-200/50 dark:border-white/10 flex items-center justify-between">
        <PostViewStatsPill post={post} />
      </div>
    </article>
  );
}

interface QuickAnonymousConfessionBoxProps {
  detectedCity: string;
  traditionLevel?: 'secular' | 'traditional' | 'observant';
  onPublishAnonymous: (payload: {
    mood: ConfessionMood;
    title: string;
    body: string;
    city: string;
  }) => Promise<void>;
}

export function QuickAnonymousConfessionBox({
  detectedCity,
  traditionLevel = 'secular',
  onPublishAnonymous,
}: QuickAnonymousConfessionBoxProps) {
  const [expanded, setExpanded] = useState(false);
  const [mood, setMood] = useState<ConfessionMood>('dilemma');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isObservant = traditionLevel === 'observant';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (cleanTitle.length < 4) return;
    setSubmitting(true);
    try {
      await onPublishAnonymous({
        mood,
        title: isObservant ? `[שאלה לרב] ${cleanTitle}` : cleanTitle,
        body:
          body.trim() ||
          (isObservant
            ? 'מבקש/ת התייעצות מכבדת ואנונימית ברוח ההלכה והקהילה.'
            : 'מחפש/ת לשמוע את הדעה הכנה של הקהילה באנונימיות מלאה.'),
        city: detectedCity || 'תל אביב-יפו',
      });
      setTitle('');
      setBody('');
      setExpanded(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      className={`rounded-2xl text-white border border-white/15 p-3.5 sm:p-4 shadow-sm backdrop-blur-md ${
        isObservant
          ? 'bg-gradient-to-l from-[#1b2434]/95 via-[#132922]/95 to-[#292014]/95'
          : 'bg-gradient-to-l from-indigo-950/90 via-[#122620]/92 to-[#0f3528]/92'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white/12 border border-white/15 flex items-center justify-center shrink-0">
            <HelpCircle className={`w-4.5 h-4.5 ${isObservant ? 'text-amber-300' : 'text-emerald-300'}`} />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-extrabold truncate">
              {isObservant
                ? 'שאלה לרב / ייעוץ אנונימי — פרטיות מלאה וכבוד הדדי'
                : 'שאלה אנונימית או וידוי מהלב — זהות מוגנת ב-100%'}
            </h3>
            <p className="text-[11px] text-emerald-100/80 truncate">
              {isObservant
                ? 'שאלה בהלכה, שלום בית, שידוכים או התלבטות אישית בלי לחשוף את שמך'
                : 'התייעצות בטוחה עם הקהילה בלי לחשוף את השם או הפרופיל שלך'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className={`h-8 px-3 rounded-xl text-slate-950 text-xs font-extrabold shrink-0 inline-flex items-center gap-1 transition-colors ${
            isObservant
              ? 'bg-amber-400 hover:bg-amber-300'
              : 'bg-emerald-500 hover:bg-emerald-400'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{expanded ? 'סגור' : isObservant ? 'שלח שאלה אנונימית' : 'כתוב באנונימיות'}</span>
        </button>
      </div>

      {expanded && (
        <form onSubmit={handleSubmit} className="mt-3 pt-3 border-t border-white/15 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.values(CONFESSION_MOODS) as MoodTheme[]).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMood(m.id)}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors ${
                  mood === m.id
                    ? 'bg-white text-slate-950'
                    : 'bg-white/10 text-emerald-100 hover:bg-white/20'
                }`}
              >
                {m.labelHe}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={130}
            required
            placeholder={
              isObservant
                ? 'נושא השאלה (למשל: שאלה בהלכות שבת, שלום בית, לימוד תורה או התלבטות...)'
                : 'כותרת השאלה או הווידוי (למשל: מתלבט אם להחליף עבודה בגיל 23...)'
            }
            className="w-full h-9 rounded-xl bg-white/12 border border-white/20 px-3 text-xs text-white placeholder:text-emerald-100/60 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />

          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={2}
            maxLength={800}
            placeholder={
              isObservant
                ? 'פרטו את הרקע כדי שרבני וחברי הקהילה יוכלו להשיב ברגישות ובדיוק...'
                : 'ספרו קצת יותר פרטים כדי שהקהילה תוכל לעזור...'
            }
            className="w-full rounded-xl bg-white/12 border border-white/20 px-3 py-2 text-xs text-white placeholder:text-emerald-100/60 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-emerald-200/80 inline-flex items-center gap-1">
              <Lock className="w-3 h-3" />
              {isObservant
                ? 'יפורסם תחת כינוי אנונימי בלבד · מענה ברוח המסורת'
                : 'יפורסם תחת כינוי אנונימי מאומת בלבד'}
            </span>
            <button
              type="submit"
              disabled={submitting || title.trim().length < 4}
              className={`h-8 px-4 rounded-xl disabled:opacity-50 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 ${
                isObservant
                  ? 'bg-amber-400 hover:bg-amber-300'
                  : 'bg-emerald-400 hover:bg-emerald-300'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'מפרסם...' : isObservant ? 'שלח באנונימיות' : 'פרסם אנונימי'}</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
