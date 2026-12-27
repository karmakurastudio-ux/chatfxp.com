import { useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Flag,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserX,
  X,
} from 'lucide-react';
import { SUBSITES } from '../types/portal';
import { formatHebrewTimeAgo } from '../utils/formatters';
import type {
  BlockedUserEntry,
  ModerationReportItem,
  ModerationReportReason,
  ReportTargetDraft,
} from '../hooks/useCommunitySafety';

const REPORT_REASONS: ReadonlyArray<{ id: ModerationReportReason; labelHe: string }> = [
  { id: 'spam', labelHe: 'ספאם או פרסום לא מורשה' },
  { id: 'harassment', labelHe: 'הטרדה או בריונות' },
  { id: 'hate_or_abuse', labelHe: 'תוכן פוגעני / אלים' },
  { id: 'scam_or_impersonation', labelHe: 'הונאה או התחזות' },
  { id: 'suspicious_link', labelHe: 'קישור חשוד / פישינג' },
  { id: 'other', labelHe: 'סיבה אחרת' },
];

const REASON_LABEL_MAP: Record<ModerationReportReason, string> = {
  spam: 'ספאם / פרסום',
  harassment: 'הטרדה / בריונות',
  hate_or_abuse: 'תוכן פוגעני',
  scam_or_impersonation: 'הונאה / התחזות',
  suspicious_link: 'קישור חשוד',
  other: 'אחר',
};

interface ReportAndBlockModalProps {
  target: ReportTargetDraft | null;
  onClose: () => void;
  onSubmitReport: (input: {
    target: ReportTargetDraft;
    reason: ModerationReportReason;
    details: string;
    alsoBlockAuthor: boolean;
  }) => Promise<boolean>;
  onBlockOnly?: (authorUid: string, authorName: string) => void;
}

export function ReportAndBlockModal({
  target,
  onClose,
  onSubmitReport,
  onBlockOnly,
}: ReportAndBlockModalProps) {
  const [reason, setReason] = useState<ModerationReportReason>('spam');
  const [details, setDetails] = useState('');
  const [alsoBlockAuthor, setAlsoBlockAuthor] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  if (!target || typeof document === 'undefined') return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const ok = await onSubmitReport({
        target,
        reason,
        details,
        alsoBlockAuthor,
      });
      if (ok) {
        setDetails('');
        setReason('spam');
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      dir="rtl"
      className="fixed inset-0 z-[120] bg-black/50 flex items-center justify-center pt-16 sm:pt-8 pb-4 px-3 sm:px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-[20px] bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 shadow-[0_24px_64px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.6)]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="דיווח על תוכן או חסימת משתמש"
      >
        <div className="px-5 py-4 border-b border-neutral-200/70 dark:border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </span>
            <h3 className="text-[15px] font-bold leading-[1.15] text-neutral-900 dark:text-white truncate">
              בטיחות קהילה · דיווח וחסימה
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/80 dark:hover:bg-white/15 flex items-center justify-center transition-all duration-150 active:scale-[0.98]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-start">
          <div className="rounded-2xl bg-neutral-50 dark:bg-white/[0.04] p-3.5 space-y-1">
            <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              {target.targetType === 'user' ? 'פרופיל מדווח' : 'תוכן מדווח'} · מאת {target.targetAuthorName}
            </div>
            <div className="text-[13px] font-bold leading-[1.35] text-neutral-900 dark:text-white line-clamp-2">
              {target.targetTitle}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-200">
              סיבת הדיווח
            </label>
            <div className="flex flex-wrap gap-1.5">
              {REPORT_REASONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setReason(item.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-150 active:scale-[0.98] ${
                    reason === item.id
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'bg-neutral-100 dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/80 dark:hover:bg-white/15'
                  }`}
                >
                  {item.labelHe}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-200">
              פירוט נוסף לצוות הניהול (אופציונלי)
            </label>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={2}
              maxLength={500}
              placeholder="מה הפריע לך או למה כדאי לבדוק את התוכן?"
              className="w-full rounded-2xl bg-neutral-100/80 dark:bg-white/[0.06] border border-transparent focus:border-rose-500 focus:bg-white dark:focus:bg-[#1c1c1e] px-3.5 py-2.5 text-[13px] leading-[1.5] text-neutral-900 dark:text-white focus:outline-none transition-colors duration-150"
            />
          </div>

          {target.targetAuthorId && (
            <label className="flex items-center gap-2.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={alsoBlockAuthor}
                onChange={(e) => setAlsoBlockAuthor(e.target.checked)}
                className="w-4 h-4 rounded border-neutral-300 text-rose-600 focus:ring-rose-500 accent-rose-600"
              />
              <span>חסום גם את {target.targetAuthorName} מהפיד שלי מיד</span>
            </label>
          )}

          <div className="flex items-center justify-between gap-2 pt-3 border-t border-neutral-200/70 dark:border-white/10">
            {onBlockOnly && target.targetAuthorId ? (
              <button
                type="button"
                onClick={() => {
                  onBlockOnly(target.targetAuthorId, target.targetAuthorName);
                  onClose();
                }}
                className="h-9 px-3.5 rounded-full bg-neutral-100 dark:bg-white/10 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/80 dark:hover:bg-white/15 inline-flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98]"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>חסום בלי לדווח</span>
              </button>
            ) : (
              <span />
            )}

            <button
              type="submit"
              disabled={submitting}
              className="h-9 px-4 rounded-full bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98]"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>{submitting ? 'שולח...' : 'שלח דיווח לניהול'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

interface SafetyAndModerationQueueModalProps {
  open: boolean;
  onClose: () => void;
  isAdmin: boolean;
  reports: ModerationReportItem[];
  loadingReports: boolean;
  blockedUsers: BlockedUserEntry[];
  onRefreshReports: () => void;
  onResolveReport: (
    reportId: string,
    action: 'remove_post' | 'dismiss' | 'suspend_author',
  ) => Promise<boolean>;
  onUnblockUser: (uid: string) => void;
}

export function SafetyAndModerationQueueModal({
  open,
  onClose,
  isAdmin,
  reports,
  loadingReports,
  blockedUsers,
  onRefreshReports,
  onResolveReport,
  onUnblockUser,
}: SafetyAndModerationQueueModalProps) {
  const [tab, setTab] = useState<'pending' | 'resolved' | 'blocked'>(isAdmin ? 'pending' : 'blocked');
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!open || typeof document === 'undefined') return null;

  const pendingReports = reports.filter((r) => r.status === 'pending');
  const resolvedReports = reports.filter((r) => r.status !== 'pending');

  const handleAction = async (
    id: string,
    action: 'remove_post' | 'dismiss' | 'suspend_author',
  ) => {
    setBusyId(id);
    try {
      await onResolveReport(id, action);
    } finally {
      setBusyId(null);
    }
  };

  return createPortal(
    <div
      dir="rtl"
      className="fixed inset-0 z-[120] bg-black/50 flex items-center justify-center pt-16 sm:pt-8 pb-4 px-3 sm:px-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] rounded-[20px] bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 shadow-[0_24px_64px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.6)] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="מרכז בטיחות ותור בדיקת דיווחים"
      >
        <div className="px-5 py-4 border-b border-neutral-200/70 dark:border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-[#0f5e43] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Shield className="w-4.5 h-4.5" />
            </span>
            <div className="min-w-0 text-start">
              <h3 className="text-[15px] font-bold leading-[1.15] text-neutral-900 dark:text-white truncate">
                {isAdmin ? 'תור ניהול, דיווחים ובטיחות קהילה' : 'בטיחות אישית ומשתמשים חסומים'}
              </h3>
              <p className="text-xs font-normal leading-[1.45] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                {isAdmin
                  ? `${pendingReports.length} דיווחים ממתינים לבדיקה · ${blockedUsers.length} משתמשים חסומים אצלך`
                  : `${blockedUsers.length} משתמשים חסומים בפיד האישי שלך`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={onRefreshReports}
                disabled={loadingReports}
                title="רענן תור דיווחים"
                className="h-8 px-3 rounded-full bg-neutral-100 dark:bg-white/10 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/80 dark:hover:bg-white/15 inline-flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingReports ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">רענן</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="סגור"
              className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/80 dark:hover:bg-white/15 flex items-center justify-center transition-all duration-150 active:scale-[0.98]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Native iOS Segmented Control */}
        <div className="px-5 py-3 border-b border-neutral-200/70 dark:border-white/10">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-white/[0.08] max-w-full overflow-x-auto no-scrollbar">
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setTab('pending')}
                  className={`h-8 px-3.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-150 active:scale-[0.98] ${
                    tab === 'pending'
                      ? 'bg-white dark:bg-[#2c2c2e] text-rose-600 dark:text-rose-400 shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  ממתינים לבדיקה ({pendingReports.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('resolved')}
                  className={`h-8 px-3.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-150 active:scale-[0.98] ${
                    tab === 'resolved'
                      ? 'bg-white dark:bg-[#2c2c2e] text-neutral-900 dark:text-white shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  טופלו ({resolvedReports.length})
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setTab('blocked')}
              className={`h-8 px-3.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-150 active:scale-[0.98] ${
                tab === 'blocked'
                  ? 'bg-white dark:bg-[#2c2c2e] text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              משתמשים שחסמתי ({blockedUsers.length})
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {tab === 'blocked' ? (
            blockedUsers.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <ShieldCheck className="w-9 h-9 text-emerald-500 mx-auto" />
                <div className="text-sm font-bold leading-[1.2] text-neutral-900 dark:text-white">
                  אין משתמשים חסומים כרגע
                </div>
                <p className="text-xs leading-[1.5] text-neutral-500 dark:text-neutral-400">
                  תוכל לחסום או לדווח על כל פוסט או פרופיל ישירות מתוך כפתור הדגל בכל כרטיס.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-neutral-200/70 dark:divide-white/10">
                {blockedUsers.map((entry) => (
                  <div
                    key={entry.uid}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 text-start">
                      <div className="text-[13px] font-bold leading-[1.2] text-neutral-900 dark:text-white truncate">
                        {entry.displayName}
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                        נחסם {formatHebrewTimeAgo(entry.blockedAt)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onUnblockUser(entry.uid)}
                      className="h-8 px-3.5 rounded-full bg-neutral-100 dark:bg-white/10 text-xs font-medium text-[#0f5e43] dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/15 transition-all duration-150 active:scale-[0.98]"
                    >
                      הסר חסימה
                    </button>
                  </div>
                ))}
              </div>
            )
          ) : (tab === 'pending' ? pendingReports : resolvedReports).length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <CheckCircle2 className="w-9 h-9 text-emerald-500 mx-auto" />
              <div className="text-sm font-bold leading-[1.2] text-neutral-900 dark:text-white">
                {tab === 'pending' ? 'תור הבדיקה נקי — אין דיווחים פתוחים!' : 'אין היסטוריית דיווחים סגורים'}
              </div>
            </div>
          ) : (
            <div className="divide-y divide-neutral-200/70 dark:divide-white/10">
              {(tab === 'pending' ? pendingReports : resolvedReports).map((rep) => {
                const subLabel = SUBSITES.find((s) => s.id === rep.subsite)?.shortLabelHe || rep.subsite;
                const isBusy = busyId === rep.id;
                return (
                  <article
                    key={rep.id}
                    className="py-4 first:pt-1 space-y-2.5 text-start"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 font-medium inline-flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          {REASON_LABEL_MAP[rep.reason] || rep.reason}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-neutral-100 dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-200 font-medium">
                          {subLabel}
                        </span>
                        <span className="text-neutral-500 dark:text-neutral-400">
                          מאת {rep.targetAuthorName}
                        </span>
                      </div>
                      <span className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                        {formatHebrewTimeAgo(rep.createdAt)}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="text-[13px] font-bold leading-[1.3] text-neutral-900 dark:text-white">
                        {rep.targetTitle}
                      </h4>
                      {rep.details && (
                        <p className="text-xs leading-[1.5] text-neutral-600 dark:text-neutral-300 bg-neutral-50 dark:bg-white/[0.04] rounded-xl px-3 py-2">
                          הערת המדווח ({rep.reporterName}): {rep.details}
                        </p>
                      )}
                    </div>

                    {rep.status === 'pending' ? (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleAction(rep.id, 'remove_post')}
                          className="h-8 px-3.5 rounded-full bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>הסר פוסט</span>
                        </button>
                        {rep.targetAuthorId && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleAction(rep.id, 'suspend_author')}
                            className="h-8 px-3.5 rounded-full bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98]"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            <span>השעה יוצר</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleAction(rep.id, 'dismiss')}
                          className="h-8 px-3.5 rounded-full bg-neutral-100 dark:bg-white/10 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/80 dark:hover:bg-white/15 text-xs font-medium transition-all duration-150 active:scale-[0.98]"
                        >
                          דחה דיווח
                        </button>
                      </div>
                    ) : (
                      <div className="text-[11px] font-medium text-[#0f5e43] dark:text-emerald-400">
                        סטטוס:{' '}
                        {rep.status === 'removed'
                          ? 'הפוסט הוסר מהפיד'
                          : rep.status === 'author_blocked'
                            ? 'היוצר הושעה והוסתר'
                            : 'הדיווח נדחה'}
                        {rep.resolvedBy ? ` · ע״י ${rep.resolvedBy}` : ''}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
