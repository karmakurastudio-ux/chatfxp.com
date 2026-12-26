import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, MessageSquarePlus, Newspaper, X } from 'lucide-react';
import { useDataFeedContext } from '../contexts/DataFeedContext';
import { cleanDisplayText } from '../utils/cleanDisplayText';

interface ArticleReaderModalProps {
  onStartTopicFromHeadline?: (headline: string, url: string) => void;
}

export function ArticleReaderModal({ onStartTopicFromHeadline }: ArticleReaderModalProps) {
  const { activeReaderArticle, closeArticleReader } = useDataFeedContext();

  useEffect(() => {
    if (!activeReaderArticle) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeArticleReader();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeReaderArticle, closeArticleReader]);

  if (!activeReaderArticle || typeof document === 'undefined') return null;

  const formattedDate = (() => {
    try {
      return new Intl.DateTimeFormat('he-IL', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(activeReaderArticle.publishedAt));
    } catch {
      return '';
    }
  })();

  const displayTitle = cleanDisplayText(activeReaderArticle.title);
  const displaySummary = cleanDisplayText(activeReaderArticle.summary, { preserveNewlines: true });
  const displaySource = cleanDisplayText(activeReaderArticle.sourceName);
  const displayCategory = cleanDisplayText(
    activeReaderArticle.categoryHe || activeReaderArticle.topicLabelHe || 'חדשות',
  );

  return createPortal(
    <div
      dir="rtl"
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-sm"
      onClick={closeArticleReader}
      role="dialog"
      aria-modal="true"
      aria-label="קריאת כתבה"
    >
      <div
        className="milk-glass-drawer w-full max-w-xl rounded-3xl border border-white/60 dark:border-emerald-200/15 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-emerald-950/10 dark:border-emerald-200/15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-[var(--theme-accent-soft)] text-[var(--theme-accent-text)] flex items-center justify-center shrink-0">
              <Newspaper className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--theme-accent-text)] truncate">
                {displayCategory}
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                {displaySource}
                {formattedDate ? ` · ${formattedDate}` : ''}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={closeArticleReader}
            aria-label="סגור חלון כתבה"
            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-950 dark:text-white leading-snug">
            {displayTitle}
          </h2>
          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
            {displaySummary ||
              'לחץ על הקישור למטה כדי לקרוא את הכתבה המלאה באתר המקור, או פתח דיון בקהילה על הנושא.'}
          </p>

          <div className="pt-3 border-t border-emerald-950/10 dark:border-emerald-200/15 flex flex-wrap items-center gap-2.5">
            {activeReaderArticle.link && /^https?:\/\//i.test(activeReaderArticle.link) && (
              <a
                href={activeReaderArticle.link}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="h-10 px-4 rounded-xl theme-accent-btn text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>קרא במקור ({displaySource})</span>
              </a>
            )}
            {onStartTopicFromHeadline && (
              <button
                type="button"
                onClick={() => {
                  onStartTopicFromHeadline(displayTitle, activeReaderArticle.link || '');
                  closeArticleReader();
                }}
                className="h-10 px-4 rounded-xl bg-white/85 dark:bg-[var(--portal-surface)] border border-[var(--portal-border)] text-slate-900 dark:text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 hover:border-[var(--theme-accent)] transition-colors"
              >
                <MessageSquarePlus className="w-4 h-4 text-[#0f5e43] dark:text-emerald-300" />
                <span>פתח דיון בקהילה</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
