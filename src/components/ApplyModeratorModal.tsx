import { useMemo, useState } from 'react';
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
        subdomain: 'chat.chatfxp.com',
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

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="הגשת מועמדות לניהול תת-קהילה"
    >
      <div className="bg-white/95 dark:bg-[#0b1f19]/96 backdrop-blur-md border border-[#d5e2d2] dark:border-emerald-800/50 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-[#e2eadf] dark:border-emerald-900/45 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#0f5e43] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                הגש מועמדות לניהול {subsiteMeta.shortLabelHe}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                ניהול קהילת {subsiteMeta.shortLabelHe}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {submitted || alreadyApplied ? (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 space-y-2 text-center">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                המועמדות שלך נקלטה בתור ההנהלה
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                נתוני הוותק והיסטוריית הפוסטים שלך הועברו לבדיקת הנהלת הקהילה.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 px-4 py-2 rounded-xl bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-xs font-semibold transition-colors"
              >
                חזרה לקהילה
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                מנהל קהילה מקבל הרשאות נעיצת פוסטים וטיפול בתוכן מפר בתוך{' '}
                <strong>{subsiteMeta.shortLabelHe}</strong>. המערכת מצרפת אוטומטית את הנתונים הבאים לבדיקת ההנהלה:
              </p>

              {/* Auto-recorded metrics */}
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[#f4f7f2] dark:bg-[#0f2920] border border-[#dce6d8] dark:border-emerald-900/45">
                <div className="flex items-center gap-2.5">
                  <CalendarDays className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">ותק חשבון</div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                      {accountAgeDays} ימים
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">היסטוריית פוסטים</div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                      {profile.postsCount} פוסטים
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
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
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                />
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{error && <span className="text-rose-600 dark:text-rose-400">{error}</span>}</span>
                  <span className="tabular-nums">{reason.trim().length}/600</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  ביטול
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-[#0f5e43] hover:bg-[#0b4b35] disabled:opacity-60 text-white text-xs font-semibold transition-colors"
                >
                  {submitting ? 'שולח מועמדות...' : 'שלח בקשת ניהול'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
