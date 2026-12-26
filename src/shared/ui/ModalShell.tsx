import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useLocale } from '../../core/locale/LocaleContext';

export interface ModalShellProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

/**
 * Shared semantic-token modal wrapper with locale-aware direction and logical padding.
 */
export function ModalShell({
  open,
  onClose,
  title,
  maxWidthClass = 'max-w-lg',
  children,
}: ModalShellProps) {
  const { dir, t } = useLocale();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      dir={dir}
      role="dialog"
      aria-modal="true"
      aria-label={title || t.nav.close}
      onClick={onClose}
      className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/50"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border)',
          color: 'var(--text-primary)',
        }}
        className={`w-full ${maxWidthClass} rounded-2xl border shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col`}
      >
        {title && (
          <div
            style={{ borderColor: 'var(--border)' }}
            className="flex items-center justify-between gap-2 px-4 py-3 border-b shrink-0"
          >
            <h2 className="text-sm font-extrabold truncate">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.nav.close}
              className="w-8 h-8 rounded-xl inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        <div className="overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}
