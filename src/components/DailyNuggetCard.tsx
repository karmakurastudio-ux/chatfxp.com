import { useState, type FormEvent } from 'react';
import {
  Award,
  BarChart2,
  Bookmark,
  BookmarkCheck,
  Brain,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Flame,
  Heart,
  History,
  Laugh,
  Lightbulb,
  ListOrdered,
  MessageSquareQuote,
  Mic,
  RefreshCw,
  Share2,
  X,
  XCircle,
} from 'lucide-react';
import {
  formatHebrewDate20YearsAgo,
  NUGGET_CATEGORY_META,
  type DailyNuggetCategory,
  type DailyNuggetItem,
  type NuggetVoteOption,
  type QuizNugget,
} from '../data/dailyNuggetsPack';
import { cleanDisplayText } from '../utils/cleanDisplayText';

interface DailyNuggetCardProps {
  item: DailyNuggetItem;
  liked: boolean;
  saved: boolean;
  vote?: NuggetVoteOption;
  quizResult?: { answer: string; isCorrect: boolean };
  pollChoice?: string;
  challengeAccepted?: boolean;
  canShowAnother: boolean;
  onToggleLike: (id: string) => void;
  onToggleSave: (id: string) => void;
  onVote: (id: string, option: NuggetVoteOption) => void;
  onAnswerQuiz: (quiz: QuizNugget, answer: string) => boolean;
  onVotePoll?: (id: string, optionId: string) => void;
  onToggleChallenge: (id: string) => void;
  onShowAnother: (category: DailyNuggetCategory) => void;
  onDismiss: (category: DailyNuggetCategory) => void;
}

const CATEGORY_ICONS: Record<DailyNuggetCategory, typeof History> = {
  history_20y: History,
  guinness: Award,
  joke: Laugh,
  quote: MessageSquareQuote,
  empowerment: Flame,
  articulation: Mic,
  fun_fact: Lightbulb,
  ways_1001: ListOrdered,
  quiz: Brain,
  poll: BarChart2,
};

function sanitizeNuggetItem<T extends DailyNuggetItem>(raw: T): T {
  const c = (v: string | undefined) => (v === undefined ? undefined : cleanDisplayText(v));
  const base = {
    ...raw,
    titleHe: cleanDisplayText(raw.titleHe),
    bodyHe: cleanDisplayText(raw.bodyHe),
  };
  switch (base.category) {
    case 'history_20y':
      return { ...base, eraTagHe: cleanDisplayText(base.eraTagHe), recapLineHe: cleanDisplayText(base.recapLineHe) } as T;
    case 'guinness':
      return {
        ...base,
        locationOrYearHe: cleanDisplayText(base.locationOrYearHe),
        recordValueHe: cleanDisplayText(base.recordValueHe),
        didYouKnowHe: cleanDisplayText(base.didYouKnowHe),
      } as T;
    case 'joke':
      return { ...base, setupHe: cleanDisplayText(base.setupHe), punchlineHe: cleanDisplayText(base.punchlineHe) } as T;
    case 'quote':
      return {
        ...base,
        quoteHe: cleanDisplayText(base.quoteHe),
        authorHe: cleanDisplayText(base.authorHe),
        authorRoleHe: c(base.authorRoleHe),
      } as T;
    case 'empowerment':
      return {
        ...base,
        durationHintHe: cleanDisplayText(base.durationHintHe),
        tipHe: cleanDisplayText(base.tipHe),
        dailyChallengeHe: cleanDisplayText(base.dailyChallengeHe),
      } as T;
    case 'articulation':
      return {
        ...base,
        lessonFocusHe: cleanDisplayText(base.lessonFocusHe),
        insteadOfHe: cleanDisplayText(base.insteadOfHe),
        sayThisHe: cleanDisplayText(base.sayThisHe),
        whyItWorksHe: cleanDisplayText(base.whyItWorksHe),
      } as T;
    case 'fun_fact':
      return { ...base, topicHe: cleanDisplayText(base.topicHe), takeawayHe: c(base.takeawayHe) } as T;
    case 'ways_1001':
      return { ...base, seriesTitleHe: cleanDisplayText(base.seriesTitleHe), bonusTwistHe: c(base.bonusTwistHe) } as T;
    case 'quiz':
      return {
        ...base,
        difficultyHe: cleanDisplayText(base.difficultyHe),
        questionHe: cleanDisplayText(base.questionHe),
        explanationHe: cleanDisplayText(base.explanationHe),
        inputPlaceholderHe: c(base.inputPlaceholderHe),
        options: base.options?.map((o) => ({ ...o, labelHe: cleanDisplayText(o.labelHe) })),
      } as T;
    case 'poll':
      return {
        ...base,
        questionHe: cleanDisplayText(base.questionHe),
        options: base.options.map((o) => ({ ...o, labelHe: cleanDisplayText(o.labelHe) })),
      } as T;
    default:
      return base as T;
  }
}

function buildShareText(item: DailyNuggetItem): string {
  const catLabel = cleanDisplayText(NUGGET_CATEGORY_META[item.category].labelHe);
  switch (item.category) {
    case 'quote':
      return `"${item.quoteHe}" — ${item.authorHe}\n(${catLabel} · chatfxp.com)`;
    case 'joke':
      return `${item.setupHe}\n${item.punchlineHe}\n(${catLabel} · chatfxp.com)`;
    case 'ways_1001':
      return `#${item.entryNumber} מתוך ${item.totalEntries} (${item.seriesTitleHe}): ${item.titleHe} — ${item.bodyHe}\nchatfxp.com`;
    case 'articulation':
      return `${catLabel}: ${item.titleHe}\nבמקום: ${item.insteadOfHe}\nאמור: ${item.sayThisHe}\nchatfxp.com`;
    case 'quiz':
      return `${catLabel}: ${item.bodyHe} ${item.questionHe}\nchatfxp.com`;
    default:
      return `${catLabel} — ${item.titleHe}\n${item.bodyHe}\nchatfxp.com`;
  }
}

export function DailyNuggetCard({
  item: rawItem,
  liked,
  saved,
  vote,
  quizResult,
  pollChoice,
  challengeAccepted = false,
  canShowAnother,
  onToggleLike,
  onToggleSave,
  onVote,
  onAnswerQuiz,
  onVotePoll,
  onToggleChallenge,
  onShowAnother,
  onDismiss,
}: DailyNuggetCardProps) {
  const item = sanitizeNuggetItem(rawItem);
  const [punchlineOpen, setPunchlineOpen] = useState(false);
  const [localPollChoice, setLocalPollChoice] = useState<string | undefined>(undefined);
  const [copiedNotice, setCopiedNotice] = useState<'quote' | 'share' | null>(null);
  const activePollChoice = pollChoice ?? localPollChoice;
  const [quizDraft, setQuizDraft] = useState('');

  const meta = NUGGET_CATEGORY_META[item.category];
  const Icon = CATEGORY_ICONS[item.category];
  const date20Ago = item.category === 'history_20y' ? formatHebrewDate20YearsAgo() : null;

  const likesCount = item.baseLikes + (liked ? 1 : 0);
  const knewCount = item.baseKnewVotes + (vote === 'knew' ? 1 : 0);
  const surprisedCount = item.baseSurprisedVotes + (vote === 'surprised' ? 1 : 0);
  const totalVotes = knewCount + surprisedCount;
  const knewPct = totalVotes > 0 ? Math.round((knewCount / totalVotes) * 100) : 50;
  const surprisedPct = 100 - knewPct;

  const triggerCopy = async (text: string, kind: 'quote' | 'share') => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopiedNotice(kind);
      window.setTimeout(() => setCopiedNotice((curr) => (curr === kind ? null : curr)), 2100);
    } catch {
      setCopiedNotice(kind);
      window.setTimeout(() => setCopiedNotice((curr) => (curr === kind ? null : curr)), 2100);
    }
  };

  const handleQuickInputSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (item.category !== 'quiz' || !quizDraft.trim()) return;
    onAnswerQuiz(item, quizDraft);
  };

  // Subtle inline secondary metadata (unboxed text separated by · — zero pill stacks)
  const secondaryMetaText = (() => {
    switch (item.category) {
      case 'history_20y':
        return date20Ago ? `${date20Ago.dateLabelHe} · ${item.eraTagHe}` : item.eraTagHe;
      case 'guinness':
        return item.locationOrYearHe;
      case 'joke':
        return 'רגעי הפסקה';
      case 'quote':
        return item.authorRoleHe ? `${item.authorHe} · ${item.authorRoleHe}` : item.authorHe;
      case 'empowerment':
        return `זמן משוער: ${item.durationHintHe}`;
      case 'articulation':
        return item.lessonFocusHe;
      case 'fun_fact':
        return item.topicHe;
      case 'ways_1001':
        return `${item.seriesTitleHe}`;
      case 'quiz':
        return `רמה: ${item.difficultyHe}`;
      case 'poll':
        return 'הקול שלך קובע';
    }
  })();

  return (
    <article
      dir="rtl"
      aria-label={`פינה יומית: ${meta.labelHe}`}
      className="rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border shadow-[0_6px_24px_-12px_rgba(15,23,42,0.12)] overflow-hidden transition-all duration-200"
      style={{
        borderColor: 'color-mix(in srgb, var(--theme-accent) 28%, var(--portal-border, #e2e5dc))',
      }}
    >
      {/* Top Bar: Theme-Bound Category Kicker + Unboxed Metadata + Subtle Controls */}
      <div
        className="px-4 py-2.5 flex items-center justify-between gap-2 flex-wrap border-b"
        style={{
          background:
            'linear-gradient(115deg, color-mix(in srgb, var(--theme-accent) 11%, transparent) 0%, color-mix(in srgb, var(--theme-gold, var(--theme-accent)) 6%, transparent) 100%)',
          borderColor: 'color-mix(in srgb, var(--theme-accent) 18%, transparent)',
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--theme-accent-soft)',
              color: 'var(--theme-accent-text)',
            }}
            aria-hidden="true"
          >
            <Icon className="w-4 h-4" />
          </span>

          <div className="min-w-0 flex items-center gap-1.5 flex-wrap text-xs">
            <span
              className="font-extrabold whitespace-nowrap"
              style={{ color: 'var(--theme-accent-text)' }}
            >
              {meta.labelHe}
            </span>
            <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">
              ·
            </span>
            <span className="text-[11.5px] font-medium text-slate-600 dark:text-slate-300 truncate">
              {secondaryMetaText}
            </span>
          </div>
        </div>

        {/* Tiny unobtrusive "Show more like this" + "Dismiss" controls */}
        <div className="flex items-center gap-1 shrink-0">
          {canShowAnother && (
            <button
              type="button"
              onClick={() => {
                setPunchlineOpen(false);
                setQuizDraft('');
                onShowAnother(item.category);
              }}
              className="h-7 px-2 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-black/[0.06] dark:hover:bg-white/[0.09] inline-flex items-center gap-1 whitespace-nowrap transition-colors"
              title="החלף לפריט נוסף בקטגוריה זו"
            >
              <RefreshCw className="w-3 h-3 shrink-0" />
              <span>הצג עוד כזה</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onDismiss(item.category)}
            className="h-7 px-2 rounded-lg text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/[0.06] dark:hover:bg-white/[0.09] inline-flex items-center gap-0.5 whitespace-nowrap transition-colors"
            title="דלג על פינה זו להיום"
            aria-label={`דלג על ${meta.labelHe} להיום`}
          >
            <span>דלג</span>
            <X className="w-3 h-3 shrink-0" />
          </button>
        </div>
      </div>

      {/* Main Content Body — Tailored to Each of the 9 Nugget Types */}
      <div className="px-4 py-3.5 space-y-3">
        {/* 1. TODAY 20 YEARS AGO */}
        {item.category === 'history_20y' && (
          <div className="space-y-2">
            <h3 className="font-display text-[15.5px] sm:text-[16.5px] font-extrabold text-slate-950 dark:text-white leading-snug">
              {item.titleHe}
            </h3>
            <p className="text-[13px] sm:text-[13.5px] text-slate-700 dark:text-slate-200 leading-relaxed">
              {item.bodyHe}
            </p>
            <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300/90 leading-relaxed pt-1 border-t border-black/[0.06] dark:border-white/[0.08]">
              {item.recapLineHe}
            </p>
          </div>
        )}

        {/* 2. GUINNESS WORLD RECORD */}
        {item.category === 'guinness' && (
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-3 flex-wrap sm:flex-nowrap">
              <div className="space-y-1.5 min-w-0 flex-1">
                <h3 className="font-display text-[15.5px] sm:text-[16.5px] font-extrabold text-slate-950 dark:text-white leading-snug">
                  {item.titleHe}
                </h3>
                <p className="text-[13px] sm:text-[13.5px] text-slate-700 dark:text-slate-200 leading-relaxed">
                  {item.bodyHe}
                </p>
              </div>
              <div
                className="px-3.5 py-2 rounded-xl text-center shrink-0 border"
                style={{
                  backgroundColor: 'var(--theme-accent-soft)',
                  borderColor: 'color-mix(in srgb, var(--theme-accent) 28%, transparent)',
                }}
              >
                <div className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300">
                  השיא הרשמי
                </div>
                <div
                  className="font-display text-base sm:text-lg font-extrabold tabular-nums whitespace-nowrap"
                  style={{ color: 'var(--theme-accent-text)' }}
                >
                  {item.recordValueHe}
                </div>
              </div>
            </div>
            <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.045] px-3 py-2 text-xs sm:text-[12.5px] text-slate-700 dark:text-slate-200 leading-relaxed">
              <strong style={{ color: 'var(--theme-accent-text)' }}>הידעת? </strong>
              {item.didYouKnowHe}
            </div>
          </div>
        )}

        {/* 3. DAILY JOKE (Tap-to-Reveal Punchline) */}
        {item.category === 'joke' && (
          <div className="space-y-2.5">
            <h3 className="font-display text-[15.5px] font-extrabold text-slate-950 dark:text-white leading-snug">
              {item.titleHe}
            </h3>
            <p className="text-[13.5px] text-slate-800 dark:text-slate-100 leading-relaxed">
              {item.bodyHe}
            </p>
            <p className="text-[13.5px] text-slate-700 dark:text-slate-200 leading-relaxed">
              {item.setupHe}
            </p>

            {!punchlineOpen ? (
              <button
                type="button"
                onClick={() => setPunchlineOpen(true)}
                className="min-h-[40px] px-4 py-2 rounded-xl theme-accent-btn text-xs sm:text-[13px] font-extrabold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Eye className="w-4 h-4 shrink-0" />
                <span>חשוף פאנץ׳ליין</span>
              </button>
            ) : (
              <div
                className="rounded-xl px-3.5 py-3 border space-y-2 transition-all duration-200"
                style={{
                  backgroundColor: 'var(--theme-accent-soft)',
                  borderColor: 'color-mix(in srgb, var(--theme-accent) 34%, transparent)',
                }}
              >
                <p className="text-[14px] font-bold text-slate-950 dark:text-white leading-relaxed">
                  {item.punchlineHe}
                </p>
                <button
                  type="button"
                  onClick={() => setPunchlineOpen(false)}
                  className="text-[11px] font-semibold inline-flex items-center gap-1 opacity-80 hover:opacity-100 transition-opacity"
                  style={{ color: 'var(--theme-accent-text)' }}
                >
                  <EyeOff className="w-3 h-3" />
                  <span>הסתר שוב</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* 4. WISDOM QUOTE (One-Tap Copy / Share) */}
        {item.category === 'quote' && (
          <div className="space-y-3">
            <blockquote className="rounded-xl bg-black/[0.025] dark:bg-white/[0.04] px-4 py-3.5 space-y-2">
              <p className="font-literary text-[16px] sm:text-[17.5px] font-bold text-slate-950 dark:text-white leading-relaxed">
                ״{item.quoteHe}״
              </p>
              <footer className="flex items-center justify-between gap-2 flex-wrap pt-1">
                <cite className="not-italic text-xs font-bold" style={{ color: 'var(--theme-accent-text)' }}>
                  — {item.authorHe}
                  {item.authorRoleHe ? ` · ${item.authorRoleHe}` : ''}
                </cite>
                <button
                  type="button"
                  onClick={() =>
                    void triggerCopy(`"${item.quoteHe}" — ${item.authorHe}`, 'quote')
                  }
                  className="h-8 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors hover:opacity-90"
                  style={{
                    backgroundColor: copiedNotice === 'quote' ? 'var(--theme-accent)' : 'var(--theme-accent-soft)',
                    color: copiedNotice === 'quote' ? 'var(--theme-accent-fg)' : 'var(--theme-accent-text)',
                    borderColor: 'color-mix(in srgb, var(--theme-accent) 30%, transparent)',
                  }}
                >
                  {copiedNotice === 'quote' ? (
                    <>
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>הציטוט הועתק!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                      <span>העתק ציטוט</span>
                    </>
                  )}
                </button>
              </footer>
            </blockquote>
          </div>
        )}

        {/* 5. SELF-EMPOWERMENT ("האתגר של היום") */}
        {item.category === 'empowerment' && (
          <div className="space-y-2.5">
            <h3 className="font-display text-[15.5px] font-extrabold text-slate-950 dark:text-white leading-snug">
              {item.titleHe}
            </h3>
            <p className="text-[13px] sm:text-[13.5px] text-slate-700 dark:text-slate-200 leading-relaxed">
              {item.tipHe}
            </p>
            <div
              className="rounded-xl px-3.5 py-3 border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              style={{
                backgroundColor: 'var(--theme-accent-soft)',
                borderColor: 'color-mix(in srgb, var(--theme-accent) 28%, transparent)',
              }}
            >
              <p className="text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-white leading-relaxed">
                {item.dailyChallengeHe}
              </p>
              <button
                type="button"
                onClick={() => onToggleChallenge(item.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                  challengeAccepted
                    ? 'theme-accent-btn'
                    : 'bg-white/90 dark:bg-black/30 text-slate-900 dark:text-white border hover:opacity-95'
                }`}
                style={
                  challengeAccepted
                    ? undefined
                    : { borderColor: 'color-mix(in srgb, var(--theme-accent) 35%, transparent)' }
                }
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{challengeAccepted ? 'לקחתי את האתגר!' : 'אני בפנים'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 6. ARTICULATION CRASH COURSE (Before/After + "שמור ללימוד" / "הבא") */}
        {item.category === 'articulation' && (
          <div className="space-y-2.5">
            <h3 className="font-display text-[15.5px] font-extrabold text-slate-950 dark:text-white leading-snug">
              {item.titleHe}
            </h3>
            <p className="text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed">
              {item.bodyHe}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.045] px-3 py-2.5 space-y-1">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  במקום לומר:
                </div>
                <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 line-through decoration-slate-400/70 leading-relaxed">
                  {item.insteadOfHe}
                </p>
              </div>
              <div
                className="rounded-xl px-3 py-2.5 space-y-1 border"
                style={{
                  backgroundColor: 'var(--theme-accent-soft)',
                  borderColor: 'color-mix(in srgb, var(--theme-accent) 32%, transparent)',
                }}
              >
                <div
                  className="text-[11px] font-extrabold"
                  style={{ color: 'var(--theme-accent-text)' }}
                >
                  שדרג לזה:
                </div>
                <p className="text-xs sm:text-[13px] font-bold text-slate-950 dark:text-white leading-relaxed">
                  {item.sayThisHe}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong style={{ color: 'var(--theme-accent-text)' }}>למה זה עובד: </strong>
              {item.whyItWorksHe}
            </p>

            <div className="flex items-center gap-2 flex-wrap pt-0.5">
              <button
                type="button"
                onClick={() => onToggleSave(item.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap transition-all ${
                  saved
                    ? 'theme-accent-btn'
                    : 'bg-black/[0.045] dark:bg-white/[0.07] text-slate-800 dark:text-slate-100 hover:bg-black/[0.08] dark:hover:bg-white/[0.12]'
                }`}
              >
                {saved ? (
                  <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Bookmark className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{saved ? 'נשמר ללימוד' : 'שמור ללימוד'}</span>
              </button>

              {canShowAnother && (
                <button
                  type="button"
                  onClick={() => onShowAnother('articulation')}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors hover:opacity-90"
                  style={{
                    borderColor: 'color-mix(in srgb, var(--theme-accent) 35%, transparent)',
                    color: 'var(--theme-accent-text)',
                  }}
                >
                  <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                  <span>הבא</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* 7. FUN FACT */}
        {item.category === 'fun_fact' && (
          <div className="space-y-2">
            <h3 className="font-display text-[15.5px] sm:text-[16.5px] font-extrabold text-slate-950 dark:text-white leading-snug">
              {item.titleHe}
            </h3>
            <p className="text-[13px] sm:text-[13.5px] text-slate-700 dark:text-slate-200 leading-relaxed">
              {item.bodyHe}
            </p>
            {item.takeawayHe && (
              <p
                className="text-xs font-semibold pt-1"
                style={{ color: 'var(--theme-accent-text)' }}
              >
                {item.takeawayHe}
              </p>
            )}
          </div>
        )}

        {/* 8. 1001 WAYS TO... */}
        {item.category === 'ways_1001' && (
          <div className="space-y-2">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span
                className="font-mono tabular-nums text-xs sm:text-[13px] font-extrabold whitespace-nowrap"
                style={{ color: 'var(--theme-accent-text)' }}
              >
                #{item.entryNumber} מתוך {item.totalEntries}
              </span>
              <h3 className="font-display text-[15.5px] font-extrabold text-slate-950 dark:text-white leading-snug">
                {item.titleHe}
              </h3>
            </div>
            <p className="text-[13px] sm:text-[13.5px] text-slate-700 dark:text-slate-200 leading-relaxed">
              {item.bodyHe}
            </p>
            {item.bonusTwistHe && (
              <p className="text-xs text-slate-600 dark:text-slate-300 bg-black/[0.025] dark:bg-white/[0.045] rounded-xl px-3 py-2">
                {item.bonusTwistHe}
              </p>
            )}
          </div>
        )}

        {/* 9. DAILY MATH & LOGIC QUIZ (Interactive Inline!) */}
        {item.category === 'quiz' && (
          <div className="space-y-3">
            <div className="space-y-1">
              <h3 className="font-display text-[15.5px] font-extrabold text-slate-950 dark:text-white leading-snug">
                {item.titleHe}
              </h3>
              <p className="text-[13px] sm:text-[13.5px] text-slate-700 dark:text-slate-200 leading-relaxed">
                {item.bodyHe}
              </p>
              <p
                className={`text-[14px] sm:text-[15px] font-extrabold pt-0.5 ${
                  item.quizKind === 'quick_input' ? 'font-mono tabular-nums tracking-wide' : ''
                }`}
                style={{ color: 'var(--theme-accent-text)' }}
                dir={item.quizKind === 'quick_input' ? 'ltr' : 'rtl'}
              >
                {item.questionHe}
              </p>
            </div>

            {item.quizKind === 'multiple_choice' && item.options && (
              <div className="grid grid-cols-2 gap-2">
                {item.options.map((opt) => {
                  const answered = Boolean(quizResult);
                  const isPicked = quizResult?.answer === opt.id;
                  const isRightOpt = opt.id === item.correctAnswer;

                  let stateClasses =
                    'bg-black/[0.035] dark:bg-white/[0.06] text-slate-900 dark:text-slate-100 border-black/10 dark:border-white/12 hover:bg-black/[0.07] dark:hover:bg-white/[0.11]';
                  if (answered) {
                    if (isRightOpt) {
                      stateClasses =
                        'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-950 dark:text-emerald-100 border-emerald-500/60 font-extrabold';
                    } else if (isPicked && !isRightOpt) {
                      stateClasses =
                        'bg-rose-500/15 dark:bg-rose-500/20 text-rose-950 dark:text-rose-100 border-rose-500/60 font-bold';
                    } else {
                      stateClasses =
                        'bg-black/[0.02] dark:bg-white/[0.03] text-slate-500 dark:text-slate-400 border-black/[0.06] dark:border-white/[0.07] opacity-70';
                    }
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={answered}
                      onClick={() => onAnswerQuiz(item, opt.id)}
                      className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs sm:text-[13px] font-semibold inline-flex items-center justify-between gap-2 text-right transition-all ${stateClasses} ${
                        answered ? 'cursor-default' : 'cursor-pointer active:scale-[0.985]'
                      }`}
                    >
                      <span className="tabular-nums">{opt.labelHe}</span>
                      {answered && isRightOpt && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      )}
                      {answered && isPicked && !isRightOpt && (
                        <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {item.quizKind === 'quick_input' && !quizResult && (
              <form onSubmit={handleQuickInputSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  value={quizDraft}
                  onChange={(e) => setQuizDraft(e.target.value)}
                  placeholder={item.inputPlaceholderHe || 'הקלד תשובה...'}
                  aria-label="תשובה לחידה היומית"
                  className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-black/[0.035] dark:bg-white/[0.06] border border-black/12 dark:border-white/15 text-sm font-mono tabular-nums text-slate-950 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2"
                  style={{ ['--tw-ring-color' as string]: 'var(--theme-accent)' }}
                />
                <button
                  type="submit"
                  disabled={!quizDraft.trim()}
                  className="h-10 px-4 rounded-xl theme-accent-btn text-xs font-extrabold whitespace-nowrap disabled:opacity-50"
                >
                  בדוק תשובה
                </button>
              </form>
            )}

            {quizResult && (
              <div
                className={`rounded-xl px-3.5 py-2.5 border space-y-1 text-xs sm:text-[13px] ${
                  quizResult.isCorrect
                    ? 'bg-emerald-500/12 dark:bg-emerald-500/18 border-emerald-500/45 text-emerald-950 dark:text-emerald-100'
                    : 'bg-rose-500/10 dark:bg-rose-500/16 border-rose-500/45 text-rose-950 dark:text-rose-100'
                }`}
              >
                <div className="font-extrabold inline-flex items-center gap-1.5">
                  {quizResult.isCorrect ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>בול פגיעה! פתרת נכון</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      <span>
                        כמעט! התשובה הנכונה:{' '}
                        {item.quizKind === 'multiple_choice'
                          ? item.options?.find((o) => o.id === item.correctAnswer)?.labelHe ??
                            item.correctAnswer
                          : item.correctAnswer}
                      </span>
                    </>
                  )}
                </div>
                <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                  {item.explanationHe}
                </p>
              </div>
            )}
          </div>
        )}

        {/* 10. QUICK POLL (Tap to vote & see live percentage bars) */}
        {item.category === 'poll' && (() => {
          const totalPollVotes = item.options.reduce(
            (sum, o) => sum + o.baseVotes + (activePollChoice === o.id ? 1 : 0),
            0,
          );
          return (
            <div className="space-y-3">
              <div className="space-y-1">
                <h3 className="font-display text-[15.5px] sm:text-[16.5px] font-extrabold text-slate-950 dark:text-white leading-snug">
                  {item.titleHe}
                </h3>
                <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.questionHe}
                </p>
              </div>
              <div className="space-y-2">
                {item.options.map((opt) => {
                  const isChosen = activePollChoice === opt.id;
                  const count = opt.baseVotes + (isChosen ? 1 : 0);
                  const pct = totalPollVotes > 0 ? Math.round((count / totalPollVotes) * 100) : 0;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setLocalPollChoice(opt.id);
                        onVotePoll?.(item.id, opt.id);
                      }}
                      aria-pressed={isChosen}
                      style={
                        isChosen
                          ? { borderColor: 'var(--theme-accent)' }
                          : undefined
                      }
                      className={`relative w-full overflow-hidden rounded-xl border px-3.5 py-2.5 text-right transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isChosen
                          ? 'bg-slate-50 dark:bg-white/[0.06] font-extrabold'
                          : 'bg-slate-50/70 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/25'
                      }`}
                    >
                      {activePollChoice && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-0 right-0 transition-all duration-500 ease-out"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: isChosen
                              ? 'color-mix(in srgb, var(--theme-accent) 20%, transparent)'
                              : 'color-mix(in srgb, var(--theme-accent) 8%, transparent)',
                          }}
                        />
                      )}
                      <span className="relative z-10 text-xs sm:text-[13px] text-slate-900 dark:text-white inline-flex items-center gap-1.5 min-w-0">
                        {isChosen && (
                          <CheckCircle2
                            className="w-4 h-4 shrink-0"
                            style={{ color: 'var(--theme-accent)' }}
                          />
                        )}
                        <span className="truncate">{opt.labelHe}</span>
                      </span>
                      {activePollChoice && (
                        <span
                          className="relative z-10 font-mono tabular-nums text-xs font-extrabold shrink-0"
                          style={{
                            color: isChosen ? 'var(--theme-accent-text)' : undefined,
                          }}
                        >
                          {pct}%
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {activePollChoice && (
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                  {totalPollVotes} הצבעות בסקר זה · ניתן להחליף בחירה בכל רגע
                </p>
              )}
            </div>
          );
        })()}
      </div>

      {/* Footer: One-Tap Playful Reactions (👍, 😲, שמור, שתף) */}
      <div className="px-4 py-2.5 border-t border-black/[0.06] dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onVote(item.id, 'knew')}
            aria-pressed={vote === 'knew'}
            aria-label={meta.knewLabelHe}
            className="h-8 px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-all border cursor-pointer"
            style={
              vote === 'knew'
                ? {
                    backgroundColor: 'var(--theme-accent)',
                    color: 'var(--theme-accent-fg)',
                    borderColor: 'var(--theme-accent)',
                  }
                : {
                    backgroundColor: 'rgba(255,255,255,0.65)',
                    borderColor: 'color-mix(in srgb, var(--theme-accent) 22%, transparent)',
                  }
            }
          >
            <span aria-hidden="true">👍</span>
            <span className="font-mono tabular-nums text-[11px]">{knewCount}</span>
          </button>

          <button
            type="button"
            onClick={() => onVote(item.id, 'surprised')}
            aria-pressed={vote === 'surprised'}
            aria-label={meta.surprisedLabelHe}
            className="h-8 px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-all border cursor-pointer"
            style={
              vote === 'surprised'
                ? {
                    backgroundColor: 'var(--theme-accent)',
                    color: 'var(--theme-accent-fg)',
                    borderColor: 'var(--theme-accent)',
                  }
                : {
                    backgroundColor: 'rgba(255,255,255,0.65)',
                    borderColor: 'color-mix(in srgb, var(--theme-accent) 22%, transparent)',
                  }
            }
          >
            <span aria-hidden="true">😲</span>
            <span className="font-mono tabular-nums text-[11px]">{surprisedCount}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleLike(item.id)}
            aria-pressed={liked}
            aria-label={liked ? 'הסר לייק' : 'אהבתי'}
            className={`h-8 px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer ${
              liked
                ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                : 'text-slate-600 dark:text-slate-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 shrink-0 ${liked ? 'fill-current' : ''}`} />
            <span className="font-mono tabular-nums text-[11px]">{likesCount}</span>
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onToggleSave(item.id)}
            aria-pressed={saved}
            aria-label={saved ? 'הסר משמורים' : 'שמור פינה'}
            className="h-8 px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap transition-colors hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
            style={saved ? { color: 'var(--theme-accent-text)' } : undefined}
          >
            {saved ? (
              <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Bookmark className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
            )}
            <span className="text-[11.5px]">{saved ? 'נשמר' : 'שמור'}</span>
          </button>

          <button
            type="button"
            onClick={() => void triggerCopy(buildShareText(item), 'share')}
            aria-label="העתק לשיתוף"
            className="h-8 px-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
          >
            {copiedNotice === 'share' ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--theme-accent-text)' }} />
                <span className="text-[11px]" style={{ color: 'var(--theme-accent-text)' }}>
                  הועתק!
                </span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[11.5px]">שתף</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
