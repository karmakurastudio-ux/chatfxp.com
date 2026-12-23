import { useCallback, useEffect, useMemo, useState } from 'react';
import { auth } from '../firebase';

export type ModerationReportReason =
  | 'spam'
  | 'harassment'
  | 'hate_or_abuse'
  | 'scam_or_impersonation'
  | 'suspicious_link'
  | 'other';

export interface ModerationReportItem {
  id: string;
  targetType: 'post' | 'user' | 'comment';
  targetId: string;
  targetTitle: string;
  targetAuthorId: string;
  targetAuthorName: string;
  subsite: string;
  reason: ModerationReportReason;
  details: string;
  reporterUid: string | null;
  reporterName: string;
  status: 'pending' | 'removed' | 'dismissed' | 'author_blocked';
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface BlockedUserEntry {
  uid: string;
  displayName: string;
  blockedAt: string;
}

export interface ReportTargetDraft {
  targetType: 'post' | 'user' | 'comment';
  targetId: string;
  targetTitle: string;
  targetAuthorId: string;
  targetAuthorName: string;
  subsite: string;
}

const BLOCKED_STORAGE_PREFIX = 'chatfxp-blocked-users-v1:';
const REPORTED_STORAGE_PREFIX = 'chatfxp-reported-ids-v1:';

function loadBlockedUsers(uid: string | null): BlockedUserEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`${BLOCKED_STORAGE_PREFIX}${uid || 'guest'}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (x): x is BlockedUserEntry =>
          Boolean(x && typeof x === 'object' && typeof (x as BlockedUserEntry).uid === 'string'),
      )
      .slice(0, 200);
  } catch {
    return [];
  }
}

function loadReportedIds(uid: string | null): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`${REPORTED_STORAGE_PREFIX}${uid || 'guest'}`);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 200) : [];
  } catch {
    return [];
  }
}

export function useCommunitySafety(params: {
  uid: string | null;
  displayName: string;
  isAdmin: boolean;
  onToast?: (msg: string) => void;
}) {
  const { uid, displayName, isAdmin, onToast } = params;

  const [blockedUsers, setBlockedUsers] = useState<BlockedUserEntry[]>(() => loadBlockedUsers(uid));
  const [reportedIds, setReportedIds] = useState<Set<string>>(() => new Set(loadReportedIds(uid)));
  const [removedPostIds, setRemovedPostIds] = useState<Set<string>>(() => new Set());
  const [suspendedAuthorIds, setSuspendedAuthorIds] = useState<Set<string>>(() => new Set());

  const [adminReports, setAdminReports] = useState<ModerationReportItem[]>([]);
  const [loadingAdminReports, setLoadingAdminReports] = useState(false);
  const [pendingReportsCount, setPendingReportsCount] = useState(0);

  // Reload per-user local lists when account changes
  useEffect(() => {
    setBlockedUsers(loadBlockedUsers(uid));
    setReportedIds(new Set(loadReportedIds(uid)));
  }, [uid]);

  // Persist blocked users
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        `${BLOCKED_STORAGE_PREFIX}${uid || 'guest'}`,
        JSON.stringify(blockedUsers.slice(0, 200)),
      );
    } catch {
      // ignore storage quota
    }
  }, [uid, blockedUsers]);

  // Persist reported IDs
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        `${REPORTED_STORAGE_PREFIX}${uid || 'guest'}`,
        JSON.stringify(Array.from(reportedIds).slice(0, 200)),
      );
    } catch {
      // ignore storage quota
    }
  }, [uid, reportedIds]);

  // Fetch global moderation enforcements (removed posts & suspended authors) on load
  const refreshEnforcements = useCallback(async () => {
    try {
      const res = await fetch('/api/moderation/enforcements');
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        removedPostIds?: string[];
        suspendedAuthorIds?: string[];
      };
      if (data.ok) {
        if (Array.isArray(data.removedPostIds)) {
          setRemovedPostIds(new Set(data.removedPostIds));
        }
        if (Array.isArray(data.suspendedAuthorIds)) {
          setSuspendedAuthorIds(new Set(data.suspendedAuthorIds));
        }
      }
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    void refreshEnforcements();
  }, [refreshEnforcements]);

  const loadAdminReports = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingAdminReports(true);
    try {
      const idToken = await auth.currentUser?.getIdToken().catch(() => undefined);
      const headers: Record<string, string> = {};
      if (idToken) headers.Authorization = `Bearer ${idToken}`;
      const res = await fetch('/api/moderation/reports', { headers });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        reports?: ModerationReportItem[];
        pendingCount?: number;
        removedPostIds?: string[];
        suspendedAuthorIds?: string[];
      };
      if (data.ok && Array.isArray(data.reports)) {
        setAdminReports(data.reports);
        setPendingReportsCount(
          typeof data.pendingCount === 'number'
            ? data.pendingCount
            : data.reports.filter((r) => r.status === 'pending').length,
        );
        if (Array.isArray(data.removedPostIds)) setRemovedPostIds(new Set(data.removedPostIds));
        if (Array.isArray(data.suspendedAuthorIds)) setSuspendedAuthorIds(new Set(data.suspendedAuthorIds));
      }
    } finally {
      setLoadingAdminReports(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      void loadAdminReports();
    }
  }, [isAdmin, loadAdminReports]);

  const blockAuthor = useCallback(
    (authorUid: string, authorName: string) => {
      const cleanUid = authorUid.trim();
      if (!cleanUid || (uid && cleanUid === uid)) return;
      setBlockedUsers((prev) => {
        if (prev.some((b) => b.uid === cleanUid)) return prev;
        return [
          {
            uid: cleanUid,
            displayName: authorName.trim() || 'משתמש חסום',
            blockedAt: new Date().toISOString(),
          },
          ...prev,
        ].slice(0, 200);
      });
      onToast?.(`המשתמש "${authorName || 'משתמש'}" נחסם — הפוסטים שלו הוסתרו מהפיד שלך.`);
    },
    [uid, onToast],
  );

  const unblockAuthor = useCallback(
    (authorUid: string) => {
      setBlockedUsers((prev) => prev.filter((b) => b.uid !== authorUid));
      onToast?.('החסימה הוסרה בהצלחה.');
    },
    [onToast],
  );

  const submitReport = useCallback(
    async (input: {
      target: ReportTargetDraft;
      reason: ModerationReportReason;
      details: string;
      alsoBlockAuthor: boolean;
    }): Promise<boolean> => {
      const { target, reason, details, alsoBlockAuthor } = input;
      try {
        const idToken = await auth.currentUser?.getIdToken().catch(() => undefined);
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (idToken) headers.Authorization = `Bearer ${idToken}`;

        const res = await fetch('/api/moderation/reports', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            targetType: target.targetType,
            targetId: target.targetId,
            targetTitle: target.targetTitle,
            targetAuthorId: target.targetAuthorId,
            targetAuthorName: target.targetAuthorName,
            subsite: target.subsite,
            reason,
            details: details.trim().slice(0, 600),
            reporterName: displayName || 'חבר קהילה',
          }),
        });
        if (!res.ok) {
          onToast?.('לא ניתן היה לשלוח את הדיווח כרגע. נסה שוב בעוד רגע.');
          return false;
        }
        setReportedIds((prev) => {
          const next = new Set(prev);
          next.add(target.targetId);
          return next;
        });
        if (alsoBlockAuthor && target.targetAuthorId) {
          blockAuthor(target.targetAuthorId, target.targetAuthorName);
        } else {
          onToast?.('הדיווח התקבל והועבר לתור הבדיקה של צוות הניהול. תודה על השמירה על הקהילה!');
        }
        if (isAdmin) {
          void loadAdminReports();
        }
        return true;
      } catch {
        onToast?.('שגיאת רשת בשליחת הדיווח.');
        return false;
      }
    },
    [displayName, blockAuthor, isAdmin, loadAdminReports, onToast],
  );

  const resolveAdminReport = useCallback(
    async (
      reportId: string,
      action: 'remove_post' | 'dismiss' | 'suspend_author',
    ): Promise<boolean> => {
      if (!isAdmin) return false;
      try {
        const idToken = await auth.currentUser?.getIdToken().catch(() => undefined);
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (idToken) headers.Authorization = `Bearer ${idToken}`;

        const res = await fetch(`/api/moderation/reports/${encodeURIComponent(reportId)}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ action }),
        });
        if (!res.ok) {
          onToast?.('פעולת הניהול נכשלה — ודא שאתה מחובר כ-Admin.');
          return false;
        }
        const data = (await res.json()) as {
          ok?: boolean;
          report?: ModerationReportItem;
          removedPostIds?: string[];
          suspendedAuthorIds?: string[];
        };
        if (data.ok) {
          setAdminReports((prev) =>
            prev.map((r) => (r.id === reportId && data.report ? data.report : r)),
          );
          setPendingReportsCount((prev) => Math.max(0, prev - 1));
          if (Array.isArray(data.removedPostIds)) setRemovedPostIds(new Set(data.removedPostIds));
          if (Array.isArray(data.suspendedAuthorIds)) setSuspendedAuthorIds(new Set(data.suspendedAuthorIds));
          onToast?.(
            action === 'remove_post'
              ? 'הפוסט הוסר מהפיד הציבורי והדיווח נסגר.'
              : action === 'suspend_author'
                ? 'המשתמש הושעה וכל הפוסטים שלו הוסתרו מהקהילה.'
                : 'הדיווח נדחה וסומן כטופל.',
          );
          return true;
        }
        return false;
      } catch {
        onToast?.('שגיאת רשת בעדכון תור הניהול.');
        return false;
      }
    },
    [isAdmin, onToast],
  );

  const blockedAuthorIds = useMemo(
    () => new Set(blockedUsers.map((b) => b.uid)),
    [blockedUsers],
  );

  return {
    blockedUsers,
    blockedAuthorIds,
    reportedIds,
    removedPostIds,
    suspendedAuthorIds,
    adminReports,
    loadingAdminReports,
    pendingReportsCount,
    blockAuthor,
    unblockAuthor,
    submitReport,
    loadAdminReports,
    resolveAdminReport,
  };
}
