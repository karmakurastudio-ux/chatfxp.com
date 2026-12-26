import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, MessageSquarePlus, Newspaper, X } from 'lucide-react';
import { useDataFeedContext } from '../contexts/DataFeedContext';
import { useLocale } from '../core/locale/LocaleContext';
import { cleanDisplayText } from '../core/text/cleanDisplayText';

interface ArticleReaderModalProps {
  onStartTopicFromHeadline?: (headline: string, url: string) => void;
}

export function ArticleReaderModal({ onStartTopicFromHeadline }: ArticleReaderModalProps) {
  const { activeReaderArticle, closeArticleReader } = useDataFeedContext();
  const { dir, locale, lang } = useLocale();

  useEffect(() => {
    if (!activeReaderArticle) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeArticleReader();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeReaderArticle, closeArticleReader]);

  if (!activeReaderArticle || typeof document === 'undefined') return null;

  const cleanTitle = cleanDisplayText(activeReaderArticle.title);
  const cleanSummary = cleanDisplayText(activeReaderArticle.summary);
  const cleanSource = cleanDisplayText(activeReaderArticle.sourceName);
  const cleanCategory = cleanDisplayText(
    activeReaderArticle.categoryHe || activeReaderArticle.topicLabelHe || (lang === 'en' ? 'News' : 'חדשות'),
  );

  const formattedDate = (() => {
    try {
      return new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(activeReaderArticle.publishedAt));
    } catch {
      return '';
    }
  })();

  return createPortal(
    <div
      dir={dir}
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/50"
      onClick={closeArticleReader}
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'en' ? 'Article Reader' : 'קריאת כתבה'}
    >
      <div
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border)',
          color: 'var(--text-primary)',
        }}
        className="w-full max-w-xl rounded-3xl border shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{ borderColor: 'var(--border)' }}
          className="px-5 py-3.5 border-b flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
            >
              <Newspaper className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div style={{ color: 'var(--accent)' }} className="text-xs font-bold truncate">
                {cleanCategory}
              </div>
              <div style={{ color: 'var(--text-secondary)' }} className="text-[11px] truncate">
                {cleanSource}
                {formattedDate ? ` · ${formattedDate}` : ''}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={closeArticleReader}
            aria-label={lang === 'en' ? 'Close article' : 'סגור חלון כתבה'}
            className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <h2 className="text-lg sm:text-xl font-extrabold leading-snug">{cleanTitle}</h2>
          <p style={{ color: 'var(--text-secondary)' }} className="text-sm leading-relaxed whitespace-pre-line">
            {cleanSummary ||
              (lang === 'en'
                ? 'Open the source article below or start a live community discussion about this story.'
                : 'לחץ על הקישור למטה כדי לקרוא את הכתבה המלאה באתר המקור, או פתח דיון בקהילה על הנושא.')}
          </p>

          <div
            style={{ borderColor: 'var(--border)' }}
            className="pt-3 border-t flex flex-wrap items-center gap-2.5"
          >
            {activeReaderArticle.link && /^https?:\/\//i.test(activeReaderArticle.link) && (
              <a
                href={activeReaderArticle.link}
                target="_blank"
                rel="noopener noreferrer nofollow"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                className="h-10 px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 hover:opacity-90 transition-opacity"
              >
                <ExternalLink className="w-4 h-4" />
                <span>
                  {lang === 'en' ? `Read on ${cleanSource}` : `קרא במקור (${cleanSource})`}
                </span>
              </a>
            )}
            {onStartTopicFromHeadline && (
              <button
                type="button"
                onClick={() => {
                  onStartTopicFromHeadline(cleanTitle, activeReaderArticle.link || '');
                  closeArticleReader();
                }}
                style={{
                  backgroundColor: 'var(--surface-muted)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-primary)',
                }}
                className="h-10 px-4 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                <span>{lang === 'en' ? 'Start Community Discussion' : 'פתח דיון בקהילה'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
