import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  AtSign,
  CheckCircle2,
  Clock,
  Loader2,
  Play,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ModeratorApplication,
  SecurityAuditCheck,
  TriageItem,
  TriageKind,
  TriageStatus,
} from '../types/portal';
import { formatHebrewTimeAgo } from '../utils/formatters';

interface TriagePanelProps {
  triageItems: TriageItem[];
  applications: ModeratorApplication[];
  currentUid: string;
  isFounder: boolean;
  onWriteAuditLog: (action: string, targetType: string, targetId: string, details: string) => Promise<void>;
  onToast: (msg: string) => void;
  onJumpToApps: () => void;
}

const KIND_LABELS: Record<TriageKind, string> = {
  error: 'שגיאת מערכת',
  auth_failure: 'כשל התחברות',
  broken_link: 'קישור שבור',
  media_failure: 'כשל מדיה/העלאה',
  flagged_post: 'דיווח תוכן',
  mod_application: 'בקשת ניהול',
};

const STATUS_COLUMNS: { id: TriageStatus; label: string }[] = [
  { id: 'waiting', label: 'ממתין' },
  { id: 'in_progress', label: 'בטיפול' },
  { id: 'resolved', label: 'טופל' },
];

export function FounderTriageBoard({
  triageItems,
  applications,
  currentUid,
  isFounder,
  onWriteAuditLog,
  onToast,
  onJumpToApps,
}: TriagePanelProps) {
  const [onlyFounderInbox, setOnlyFounderInbox] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const founderEscalated = useMemo(
    () => triageItems.filter((item) => item.taggedFounder && item.status !== 'resolved'),
    [triageItems],
  );
  const pendingApps = useMemo(
    () => applications.filter((a) => a.status === 'pending'),
    [applications],
  );

  const visibleItems = useMemo(
    () => (onlyFounderInbox ? founderEscalated : triageItems),
    [onlyFounderInbox, founderEscalated, triageItems],
  );

  const handleStatusChange = async (item: TriageItem, nextStatus: TriageStatus) => {
    setBusyId(`status-${item.id}`);
    try {
      await updateDoc(doc(db, 'triageItems', item.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await onWriteAuditLog(
        'triage_status_change',
        'triageItem',
        item.id,
        `סטטוס פריט "${item.title.slice(0, 50)}" עודכן ל-${nextStatus}`,
      );
      onToast('סטטוס הפריט עודכן בתור.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `triageItems/${item.id}`);
      onToast('לא ניתן היה לעדכן את הסטטוס.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleTagFounder = async (item: TriageItem) => {
    setBusyId(`tag-${item.id}`);
    try {
      const nextTagged = !item.taggedFounder;
      await updateDoc(doc(db, 'triageItems', item.id), {
        taggedFounder: nextTagged,
        taggedByUid: currentUid,
        updatedAt: serverTimestamp(),
      });
      await onWriteAuditLog(
        nextTagged ? 'triage_tag_founder' : 'triage_untag_founder',
        'triageItem',
        item.id,
        nextTagged ? `סומן @founder על "${item.title}"` : `הוסר תיוג @founder מ-"${item.title}"`,
      );
      onToast(nextTagged ? 'הפריט הועבר לתיבת "ממתין למייסד" (@founder).' : 'תיוג @founder הוסר.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `triageItems/${item.id}`);
      onToast('שגיאה בעדכון תיוג @founder.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteTriage = async (item: TriageItem) => {
    if (!isFounder) return;
    setBusyId(`del-${item.id}`);
    try {
      await deleteDoc(doc(db, 'triageItems', item.id));
      onToast('הפריט נמחק מהתור.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `triageItems/${item.id}`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Priority Waiting on Founder Inbox Strip */}
      <div className="p-4 rounded-xl border border-amber-300/80 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/25 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <AlertTriangle className="w-4.5 h-4.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
              תיבת עדיפות: ממתין למייסד (@founder) · {founderEscalated.length} פריטים דחופים
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
              כל מנהל ראשי או מנהל תת-קהילה יכול לתייג <span className="font-mono font-semibold">@founder</span> על תקלות דחופות להקפצה ישירה לראש התור.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {pendingApps.length > 0 && (
            <button
              type="button"
              onClick={onJumpToApps}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100/60"
            >
              {pendingApps.length} בקשות ניהול ממתינות
            </button>
          )}
          <button
            type="button"
            onClick={() => setOnlyFounderInbox((v) => !v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              onlyFounderInbox
                ? 'bg-amber-600 text-white'
                : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
            }`}
          >
            {onlyFounderInbox ? 'הצג את כל התור' : `סנן @founder (${founderEscalated.length})`}
          </button>
        </div>
      </div>

      {/* 3-Column Triage Board: ממתין / בטיפול / טופל */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {STATUS_COLUMNS.map((col) => {
          const items = visibleItems.filter((i) => i.status === col.id);
          return (
            <div
              key={col.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 flex flex-col min-h-[260px]"
            >
              <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-white">{col.label}</span>
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {items.length}
                </span>
              </div>
              <div className="p-2.5 space-y-2.5 flex-1 overflow-y-auto max-h-[420px]">
                {items.length === 0 ? (
                  <div className="py-10 text-center text-[11px] text-slate-400 dark:text-slate-500">
                    אין פריטים בעמודת "{col.label}"
                  </div>
                ) : (
                  items.map((item) => (
                    <div
                      key={item.id}
                      className={`p-3 rounded-xl border bg-white dark:bg-slate-900 space-y-2 ${
                        item.taggedFounder
                          ? 'border-amber-400 dark:border-amber-600'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {KIND_LABELS[item.kind]} · {item.subsite}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3" />
                          {formatHebrewTimeAgo(item.createdAtMs ? new Date(item.createdAtMs) : undefined)}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                        {item.title}
                      </div>
                      {item.details && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                          {item.details}
                        </p>
                      )}
                      {item.taggedFounder && (
                        <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                          <AtSign className="w-3 h-3" />
                          מתויג @founder · ממתין למייסד
                        </div>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-1">
                          {col.id !== 'in_progress' && (
                            <button
                              type="button"
                              disabled={busyId === `status-${item.id}`}
                              onClick={() => void handleStatusChange(item, 'in_progress')}
                              className="px-2 py-1 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-[10px] font-semibold hover:bg-blue-100"
                            >
                              בטיפול
                            </button>
                          )}
                          {col.id !== 'resolved' && (
                            <button
                              type="button"
                              disabled={busyId === `status-${item.id}`}
                              onClick={() => void handleStatusChange(item, 'resolved')}
                              className="px-2 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold hover:bg-emerald-100"
                            >
                              טופל
                            </button>
                          )}
                          {col.id === 'resolved' && (
                            <button
                              type="button"
                              disabled={busyId === `status-${item.id}`}
                              onClick={() => void handleStatusChange(item, 'waiting')}
                              className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-semibold"
                            >
                              החזר לממתין
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={busyId === `tag-${item.id}`}
                            onClick={() => void handleToggleTagFounder(item)}
                            className={`px-2 py-1 rounded-md text-[10px] font-semibold inline-flex items-center gap-0.5 ${
                              item.taggedFounder
                                ? 'bg-amber-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-amber-700'
                            }`}
                          >
                            @founder
                          </button>
                          {isFounder && (
                            <button
                              type="button"
                              disabled={busyId === `del-${item.id}`}
                              onClick={() => void handleDeleteTriage(item)}
                              aria-label="מחק פריט"
                              className="p-1 rounded-md text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// One-Click Live Security & Permissions Audit Panel ("בדיקת אבטחה והרשאות")
// ============================================================================

const CATEGORY_LABELS_HE: Record<SecurityAuditCheck['category'], string> = {
  admin_panel: 'בידוד לוח ניהול, תור תקלות ושותפים',
  my_data: 'פרטיות "הנתונים שלי" (Owner-Only PII)',
  sub_admin_scope: 'גבולות הרשאה של מנהלי תת-קהילות',
  privilege_escalation: 'מניעת שדרוג הרשאות עצמי',
  hidden_api_env: 'חסימת נקודות API נסתרות ומשתני סביבה',
};

interface SecurityAuditPanelProps {
  isFounder: boolean;
  onWriteAuditLog: (action: string, targetType: string, targetId: string, details: string) => Promise<void>;
}

export function LiveSecurityAuditPanel({ isFounder, onWriteAuditLog }: SecurityAuditPanelProps) {
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    ok: boolean;
    ranAtIso: string;
    totalChecks: number;
    passedChecks: number;
    failedChecks: number;
    checks: SecurityAuditCheck[];
  } | null>(null);

  const handleRunLiveAudit = async () => {
    if (!isFounder) return;
    setRunning(true);
    setError('');
    try {
      const idToken = await auth.currentUser?.getIdToken(true);
      if (!idToken) {
        setError('לא נמצא אסימון Google פעיל — נא להתחבר מחדש.');
        return;
      }
      const res = await fetch('/api/admin/audit-security', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || `השרת החזיר שגיאה (${res.status})`);
        return;
      }
      setResult(data);
      await onWriteAuditLog(
        'run_live_security_audit',
        'securityAudit',
        'portal',
        `בדיקת אבטחה חיה: ${data.passedChecks}/${data.totalChecks} בדיקות עברו בהצלחה`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאת רשת בהרצת בדיקת האבטחה.');
    } finally {
      setRunning(false);
    }
  };

  const grouped = useMemo(() => {
    if (!result) return [];
    const order: SecurityAuditCheck['category'][] = [
      'admin_panel',
      'my_data',
      'sub_admin_scope',
      'privilege_escalation',
      'hidden_api_env',
    ];
    return order
      .map((cat) => ({
        category: cat,
        title: CATEGORY_LABELS_HE[cat],
        items: result.checks.filter((c) => c.category === cat),
      }))
      .filter((g) => g.items.length > 0);
  }, [result]);

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
            בדיקת אבטחה והרשאות חיה (Live Security Audit)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            מריצה סימולציית תקיפה בזמן אמת מול השרת ומסד הנתונים (Firestore Rules) עבור 5 דרגות ההרשאה ומאמתת חסימת גישה לא מורשית.
          </p>
        </div>
        <button
          type="button"
          disabled={!isFounder || running}
          onClick={() => void handleRunLiveAudit()}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shadow-xs"
        >
          {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          {running ? 'מריץ בדיקות הרשאה...' : 'בדיקת אבטחה והרשאות'}
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <div
            className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
              result.ok
                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30'
                : 'border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {result.ok ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
              )}
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {result.ok
                    ? `כל ${result.totalChecks} בדיקות האבטחה עברו בהצלחה`
                    : `נמצאו ${result.failedChecks} כשלי אבטחה מתוך ${result.totalChecks} בדיקות`}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 font-mono">
                  {new Date(result.ranAtIso).toLocaleString('he-IL')}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
              <span className="text-emerald-700 dark:text-emerald-400">עברו: {result.passedChecks}</span>
              <span className="text-rose-700 dark:text-rose-400">נכשלו: {result.failedChecks}</span>
            </div>
          </div>

          <div className="space-y-3">
            {grouped.map((group) => (
              <div
                key={group.category}
                className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200">
                  {group.title}
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {group.items.map((check) => (
                    <div
                      key={check.id}
                      className="px-3.5 py-2.5 bg-white dark:bg-slate-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                          <span>{check.labelHe}</span>
                          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            ({check.roleTested} · {check.target})
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {check.detailHe}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                          check.passed
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                            : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                        }`}
                      >
                        {check.passed ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            עבר
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5" />
                            נכשל
                          </>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
