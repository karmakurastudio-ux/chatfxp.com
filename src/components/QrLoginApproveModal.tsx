import { useEffect, useState } from 'react';
import { CheckCircle2, Laptop, Loader2, QrCode, ShieldCheck, X } from 'lucide-react';
import { UserAvatar } from './PortalLogo';

export interface PendingQrApproval {
  sessionId: string;
  code: string;
}

interface QrLoginApproveModalProps {
  open: boolean;
  initialPair: PendingQrApproval | null;
  userDisplayName: string;
  userEmail: string;
  userAvatarUrl: string;
  getAuthToken: () => Promise<string | null>;
  onClose: () => void;
  onApproved?: () => void;
}

/**
 * Mobile / Companion Device QR Approval Modal.
 * Opens automatically when a signed-in user scans the desktop QR code (`/?qr_login=...&code=...`),
 * or manually from the Account menu to type the `FXP-XXX-XXXX` pairing code shown on desktop.
 */
export function QrLoginApproveModal({
  open,
  initialPair,
  userDisplayName,
  userEmail,
  userAvatarUrl,
  getAuthToken,
  onClose,
  onApproved,
}: QrLoginApproveModalProps) {
  const [manualCode, setManualCode] = useState(initialPair?.code || '');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [approvedMsg, setApprovedMsg] = useState('');

  useEffect(() => {
    if (open) {
      setManualCode(initialPair?.code || '');
      setErrorMsg('');
      setApprovedMsg('');
      setSubmitting(false);
    }
  }, [open, initialPair?.code, initialPair?.sessionId]);

  if (!open) return null;

  const activeCode = (initialPair?.code || manualCode).toUpperCase().trim();

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCode || activeCode.length < 6) {
      setErrorMsg('נא להזין את קוד ההתאמה המופיע על מסך המחשב (למשל FXP-XXX-XXXX).');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const token = await getAuthToken();
      if (!token) {
        setErrorMsg('לא ניתן לאמת את החשבון הפעיל. נסה להתחבר מחדש.');
        return;
      }

      const res = await fetch('/api/auth/qr/approve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sessionId: initialPair?.sessionId || '',
          code: activeCode,
          displayName: userDisplayName,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; messageHe?: string };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'לא ניתן היה לאשר את הקוד. רענן את הקוד במחשב ונסה שוב.');
        return;
      }

      setApprovedMsg(data.messageHe || 'הכניסה למחשב אושרה בהצלחה!');
      onApproved?.();
      window.setTimeout(() => {
        onClose();
      }, 1700);
    } catch {
      setErrorMsg('שגיאת תקשורת מול השרת. נסה שוב.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (initialPair?.sessionId || activeCode) {
      await fetch('/api/auth/qr/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: initialPair?.sessionId || '',
          code: activeCode,
        }),
      }).catch(() => {});
    }
    onClose();
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="אישור כניסה למחשב באמצעות QR"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#dce8e0] dark:border-[#1c352c] shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 bg-gradient-to-l from-[#0f5e43] to-[#083827] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5 text-emerald-200" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-base font-extrabold truncate">
                אישור כניסה למחשב אחר
              </h2>
              <p className="text-[11px] text-emerald-100/90">
                התחברות מאובטחת באמצעות QR / קוד התאמה
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 inline-flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleApprove} className="p-5 space-y-4">
          {/* Active Signed-In Account Preview */}
          <div className="rounded-xl bg-[#f5faf7] dark:bg-[#091713] border border-[#dce8e0] dark:border-[#1c352c] p-3 flex items-center gap-3">
            <UserAvatar src={userAvatarUrl} name={userDisplayName} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-slate-950 dark:text-white truncate">
                {userDisplayName}
              </div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate" dir="ltr">
                {userEmail}
              </div>
            </div>
            <ShieldCheck className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
          </div>

          {initialPair?.code ? (
            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/70 p-4 text-center space-y-1.5">
              <div className="text-xs text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5">
                <Laptop className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
                <span>ודא שהקוד הזה תואם לקוד שעל מסך המחשב:</span>
              </div>
              <div
                dir="ltr"
                className="font-mono tabular-nums text-2xl font-extrabold tracking-[0.16em] text-[#0f5e43] dark:text-emerald-300"
              >
                {initialPair.code}
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label
                htmlFor="qr-manual-pair-code"
                className="block text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                הזן את הקוד שמופיע מתחת ל-QR על מסך המחשב
              </label>
              <input
                id="qr-manual-pair-code"
                type="text"
                dir="ltr"
                maxLength={16}
                value={manualCode}
                onChange={(e) => {
                  setManualCode(e.target.value.toUpperCase());
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="FXP-XXX-XXXX"
                className="w-full h-12 px-4 rounded-xl bg-white dark:bg-[#091713] border border-[#cddad2] dark:border-[#1c352c] focus:border-[#0f5e43] focus:outline-none text-center font-mono text-lg font-extrabold tracking-[0.14em] text-slate-950 dark:text-white"
              />
            </div>
          )}

          {approvedMsg && (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-300 dark:border-emerald-700 px-3.5 py-2.5 text-xs font-bold text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{approvedMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={submitting || Boolean(approvedMsg)}
              className="flex-1 h-11 rounded-full bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{approvedMsg ? 'אושר בהצלחה!' : 'אשר כניסה למחשב'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCancel()}
              disabled={submitting}
              className="h-11 px-4 rounded-full border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              ביטול
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
