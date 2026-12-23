import { useState, type FormEvent } from 'react';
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

  if (!target) return null;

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

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="דיווח על תוכן או חסימת משתמש"
      >
        <div className="px-4 py-3.5 border-b border-[#ecefe8] dark:border-[#1c352c] flex items-center justify-between gap-2 bg-rose-50/60 dark:bg-rose-950/25">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <h3 className="text-sm font-extrabold text-slate-950 dark:text-white truncate">
              בטיחות קהילה · דיווח וחסימה
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="w-7 h-7 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3.5 text-right">
          <div className="rounded-xl bg-slate-50 dark:bg-[#122620] border border-slate-200/80 dark:border-[#1f3b32] p-3 space-y-1">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {target.targetType === 'user' ? 'פרופיל מדווח' : 'תוכן מדווח'} · מאת {target.targetAuthorName}
            </div>
            <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2">
              {target.targetTitle}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              סיבת הדיווח
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {REPORT_REASONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setReason(item.id)}
                  className={`px-2.5 py-2 rounded-xl text-[11px] font-bold text-right border transition-colors ${
                    reason === item.id
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white dark:bg-[#11251e] border-slate-200 dark:border-[#1f3a31] text-slate-700 dark:text-slate-200 hover:border-rose-400'
                  }`}
                >
                  {item.labelHe}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              פירוט נוסף לצוות הניהול (אופציונלי)
            </label>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={2}
              maxLength={500}
              placeholder="מה הפריע לך או למה כדאי לבדוק את התוכן?"
              className="w-full rounded-xl bg-slate-50 dark:bg-[#0a1915] border border-slate-200 dark:border-[#1f3b32] px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500/40"
            />
          </div>

          {target.targetAuthorId && (
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={alsoBlockAuthor}
                onChange={(e) => setAlsoBlockAuthor(e.target.checked)}
                className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
              />
              <span>חסום גם את {target.targetAuthorName} מהפיד שלי מיד</span>
            </label>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            {onBlockOnly && target.targetAuthorId ? (
              <button
                type="button"
                onClick={() => {
                  onBlockOnly(target.targetAuthorId, target.targetAuthorName);
                  onClose();
                }}
                className="h-9 px-3 rounded-xl border border-slate-300 dark:border-[#244238] text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#152e26] inline-flex items-center gap-1.5"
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
              className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>{submitting ? 'שולח...' : 'שלח דיווח לניהול'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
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

  if (!open) return null;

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

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[84dvh] rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="מרכז בטיחות ותור בדיקת דיווחים"
      >
        <div className="px-4 py-3.5 border-b border-[#ecefe8] dark:border-[#1c352c] flex items-center justify-between gap-2 bg-[#f5f8f4] dark:bg-[#0a1915]">
          <div className="flex items-center gap-2 min-w-0">
            <Shield className="w-5 h-5 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-slate-950 dark:text-white truncate">
                {isAdmin ? 'תור ניהול, דיווחים ובטיחות קהילה' : 'בטיחות אישית ומשתמשים חסומים'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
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
                className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#213e34] text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-[#132b23] inline-flex items-center gap-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingReports ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">רענן</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="סגור"
              className="w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-4 py-2 border-b border-[#ecefe8] dark:border-[#1c352c] flex items-center gap-2 overflow-x-auto no-scrollbar">
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => setTab('pending')}
                className={`h-8 px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                  tab === 'pending'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-100 dark:bg-[#132922] text-slate-700 dark:text-slate-200'
                }`}
              >
                ממתינים לבדיקה ({pendingReports.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('resolved')}
                className={`h-8 px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                  tab === 'resolved'
                    ? 'bg-[#0f5e43] text-white'
                    : 'bg-slate-100 dark:bg-[#132922] text-slate-700 dark:text-slate-200'
                }`}
              >
                טופלו ({resolvedReports.length})
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setTab('blocked')}
            className={`h-8 px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
              tab === 'blocked'
                ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-[#132922] text-slate-700 dark:text-slate-200'
            }`}
          >
            משתמשים שחסמתי ({blockedUsers.length})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {tab === 'blocked' ? (
            blockedUsers.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <ShieldCheck className="w-9 h-9 text-emerald-500 mx-auto" />
                <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  אין משתמשים חסומים כרגע
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  תוכל לחסום או לדווח על כל פוסט או פרופיל ישירות מתוך כפתור הדגל בכל כרטיס.
                </p>
              </div>
            ) : (
              blockedUsers.map((entry) => (
                <div
                  key={entry.uid}
                  className="rounded-xl border border-slate-200 dark:border-[#1e3930] bg-slate-50/70 dark:bg-[#11251e] px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {entry.displayName}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      נחסם {formatHebrewTimeAgo(entry.blockedAt)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUnblockUser(entry.uid)}
                    className="h-8 px-3 rounded-lg border border-slate-300 dark:border-[#25453a] bg-white dark:bg-[#0d1e19] text-xs font-bold text-[#0f5e43] dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-[#163128]"
                  >
                    הסר חסימה
                  </button>
                </div>
              ))
            )
          ) : (tab === 'pending' ? pendingReports : resolvedReports).length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <CheckCircle2 className="w-9 h-9 text-emerald-500 mx-auto" />
              <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                {tab === 'pending' ? 'תור הבדיקה נקי — אין דיווחים פתוחים!' : 'אין היסטוריית דיווחים סגורים'}
              </div>
            </div>
          ) : (
            (tab === 'pending' ? pendingReports : resolvedReports).map((rep) => {
              const subLabel = SUBSITES.find((s) => s.id === rep.subsite)?.shortLabelHe || rep.subsite;
              const isBusy = busyId === rep.id;
              return (
                <article
                  key={rep.id}
                  className="rounded-xl border border-slate-200 dark:border-[#1e3930] bg-white dark:bg-[#10231c] p-3.5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-bold inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        {REASON_LABEL_MAP[rep.reason] || rep.reason}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#173028] text-slate-700 dark:text-slate-200 font-semibold">
                        {subLabel}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        מאת {rep.targetAuthorName}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatHebrewTimeAgo(rep.createdAt)}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-xs font-extrabold text-slate-950 dark:text-white">
                      {rep.targetTitle}
                    </h4>
                    {rep.details && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#0b1a15] rounded-lg px-2.5 py-1.5">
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
                        className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>הסר פוסט</span>
                      </button>
                      {rep.targetAuthorId && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleAction(rep.id, 'suspend_author')}
                          className="h-8 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <UserX className="w-3.5 h-3.5" />
                          <span>השעה יוצר</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleAction(rep.id, 'dismiss')}
                        className="h-8 px-3 rounded-lg border border-slate-300 dark:border-[#244238] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#173028] text-xs font-bold"
                      >
                        דחה דיווח
                      </button>
                    </div>
                  ) : (
                    <div className="text-[11px] font-bold text-[#0f5e43] dark:text-emerald-400">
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
            })
          )}
        </div>
      </div>
    </div>
  );
}
