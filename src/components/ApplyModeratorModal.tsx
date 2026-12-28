import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, CheckCircle2, FileText, ShieldCheck, X } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { SUBSITES, type PublicProfile, type SubsiteId } from '../types/portal';
import { reportPortalFriction } from '../utils/triageReporter';

interface ApplyModeratorModalProps {
  open: boolean;
  onClose: () => void;
  subsite: SubsiteId | 'chat';
  profile: PublicProfile | null;
  currentUid: string | null;
  alreadyApplied?: boolean;
  onSubmitted?: () => void;
}

export function ApplyModeratorModal({
  open,
  onClose,
  subsite,
  profile,
  currentUid,
  alreadyApplied = false,
  onSubmitted,
}: ApplyModeratorModalProps) {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const subsiteMeta = useMemo(() => {
    if (subsite === 'chat') {
      return {
        id: 'chat',
        shortLabelHe: 'חדרי הצ׳אט החיים',
        subdomain: 'chatfxp.com/chat',
      };
    }
    return SUBSITES.find((s) => s.id === subsite) || SUBSITES[0];
  }, [subsite]);

  const accountAgeDays = useMemo(() => {
    if (!profile?.createdAtMs) return 0;
    return Math.max(0, Math.floor((Date.now() - profile.createdAtMs) / (1000 * 60 * 60 * 24)));
  }, [profile?.createdAtMs]);

  if (!open || !currentUid || !profile) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < 10) {
      setError('יש לכתוב לפחות 10 תווים כדי להסביר מדוע מתאים לך לנהל קהילה זו.');
      return;
    }
    setSubmitting(true);
    setError('');
    const appId = `${currentUid}_${subsite}`;
    try {
      await setDoc(doc(db, 'moderatorApplications', appId), {
        applicantUid: currentUid,
        applicantName: profile.displayName.slice(0, 60),
        applicantHandle: profile.handle.slice(0, 36),
        applicantAvatar: (profile.avatarUrl || '').slice(0, 500),
        subsite,
        accountAgeDays,
        postsCount: Math.max(0, Number(profile.postsCount) || 0),
        reason: trimmed.slice(0, 600),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      void reportPortalFriction({
        kind: 'mod_application',
        title: `בקשה לניהול קהילה: ${profile.displayName} → ${subsiteMeta.shortLabelHe}`,
        details: `ותק ${accountAgeDays} ימים · ${profile.postsCount} פוסטים · ${trimmed.slice(0, 260)}`,
        subsite,
        reporterUid: currentUid,
      });
      setSubmitted(true);
      setReason('');
      onSubmitted?.();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `moderatorApplications/${appId}`);
      setError('לא ניתן היה לשלוח את המועמדות כרגע. ייתכן שכבר קיימת בקשה פתוחה עבור קהילה זו.');
    } finally {
      setSubmitting(false);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      dir="rtl"
      onClick={onClose}
      className="fixed inset-0 z-[120] bg-black/50 flex items-center justify-center pt-16 sm:pt-8 pb-4 px-3 sm:px-4"
      role="dialog"
      aria-modal="true"
      aria-label="הגשת מועמדות לניהול תת-קהילה"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-[20px] bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 shadow-[0_24px_64px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.6)]"
      >
        <div className="px-5 py-4 border-b border-neutral-200/70 dark:border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#0f5e43] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0 text-start">
              <h2 className="text-[15px] font-bold leading-[1.15] text-neutral-900 dark:text-white truncate">
                הגש מועמדות לניהול {subsiteMeta.shortLabelHe}
              </h2>
              <p className="text-xs font-normal leading-[1.45] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                ניהול קהילת {subsiteMeta.shortLabelHe}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/80 dark:hover:bg-white/15 flex items-center justify-center transition-all duration-150 active:scale-[0.98] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {submitted || alreadyApplied ? (
            <div className="py-4 px-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 space-y-2.5 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <div className="text-[15px] font-bold leading-[1.2] text-neutral-900 dark:text-white">
                המועמדות שלך נקלטה בתור ההנהלה
              </div>
              <p className="text-xs leading-[1.5] text-neutral-600 dark:text-neutral-300">
                נתוני הוותק והיסטוריית הפוסטים שלך הועברו לבדיקת הנהלת הקהילה.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 h-9 px-5 rounded-full bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-medium transition-all duration-150 active:scale-[0.98]"
              >
                חזרה לקהילה
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-[13px] font-normal leading-[1.5] text-neutral-600 dark:text-neutral-300 text-start">
                מנהל קהילה מקבל הרשאות נעיצת פוסטים וטיפול בתוכן מפר בתוך{' '}
                <strong className="font-bold text-neutral-900 dark:text-white">{subsiteMeta.shortLabelHe}</strong>.
                הנתונים הבאים מצורפים אוטומטית לבדיקת ההנהלה:
              </p>

              {/* Auto-recorded metrics — flat tinted strip without boxy nested borders */}
              <div className="grid grid-cols-2 divide-x divide-x-reverse divide-neutral-200/70 dark:divide-white/10 rounded-2xl bg-neutral-50 dark:bg-white/[0.04] py-3">
                <div className="flex items-center gap-2.5 px-4">
                  <CalendarDays className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
                  <div className="text-start">
                    <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">ותק חשבון</div>
                    <div className="text-sm font-bold leading-[1.2] text-neutral-900 dark:text-white tabular-nums mt-0.5">
                      {accountAgeDays} ימים
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 px-4">
                  <FileText className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
                  <div className="text-start">
                    <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">היסטוריית פוסטים</div>
                    <div className="text-sm font-bold leading-[1.2] text-neutral-900 dark:text-white tabular-nums mt-0.5">
                      {profile.postsCount} פוסטים
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-start">
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-200 mb-1.5">
                  למה מתאים לך לנהל את הקהילה הזו? (10–600 תווים)
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={10}
                  maxLength={600}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="ספר בקצרה על הניסיון שלך בקהילה, הזמינות שלך ואיך תשמור על שיח מכבד ופעיל..."
                  className="w-full p-3.5 rounded-2xl bg-neutral-100/80 dark:bg-white/[0.06] border border-transparent focus:border-[#0f5e43] dark:focus:border-emerald-400 focus:bg-white dark:focus:bg-[#1c1c1e] focus:outline-none text-[13px] leading-[1.5] text-neutral-900 dark:text-white transition-colors duration-150"
                />
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
                  <span>{error && <span className="text-rose-600 dark:text-rose-400 font-medium">{error}</span>}</span>
                  <span className="tabular-nums">{reason.trim().length}/600</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-200/70 dark:border-white/10">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-4 rounded-full text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/10 transition-all duration-150 active:scale-[0.98]"
                >
                  ביטול
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-9 px-5 rounded-full bg-[#0f5e43] hover:bg-[#0b4b35] disabled:opacity-60 text-white text-xs font-medium transition-all duration-150 active:scale-[0.98]"
                >
                  {submitting ? 'שולח מועמדות...' : 'שלח בקשת ניהול'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
