import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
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

  if (!open || typeof document === 'undefined') return null;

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

  return createPortal(
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="אישור כניסה למחשב באמצעות QR"
      onClick={onClose}
      className="fixed inset-0 z-[120] bg-black/50 flex items-center justify-center pt-16 sm:pt-8 pb-4 px-3 sm:px-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-[20px] bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 shadow-[0_24px_64px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.6)]"
      >
        <div className="px-5 py-4 border-b border-neutral-200/70 dark:border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-[#0f5e43] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <QrCode className="w-4.5 h-4.5" />
            </span>
            <div className="min-w-0 text-start">
              <h2 className="text-[15px] font-bold leading-[1.15] text-neutral-900 dark:text-white truncate">
                אישור כניסה למחשב אחר
              </h2>
              <p className="text-xs font-normal leading-[1.45] text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                התחברות מאובטחת באמצעות QR / קוד התאמה
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/80 dark:hover:bg-white/15 inline-flex items-center justify-center transition-all duration-150 active:scale-[0.98] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleApprove} className="p-5 space-y-4">
          {/* Active Signed-In Account Preview */}
          <div className="rounded-2xl bg-neutral-50 dark:bg-white/[0.04] p-3.5 flex items-center gap-3">
            <UserAvatar src={userAvatarUrl} name={userDisplayName} size="sm" />
            <div className="min-w-0 flex-1 text-start">
              <div className="text-[13px] font-bold leading-[1.2] text-neutral-900 dark:text-white truncate">
                {userDisplayName}
              </div>
              <div className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 truncate mt-0.5" dir="ltr">
                {userEmail}
              </div>
            </div>
            <ShieldCheck className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
          </div>

          {initialPair?.code ? (
            <div className="rounded-2xl bg-emerald-50/75 dark:bg-emerald-500/10 p-4 text-center space-y-1.5">
              <div className="text-xs leading-[1.45] text-neutral-600 dark:text-neutral-300 inline-flex items-center gap-1.5">
                <Laptop className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
                <span>ודא שהקוד הזה תואם לקוד שעל מסך המחשב:</span>
              </div>
              <div
                dir="ltr"
                className="font-mono tabular-nums text-2xl font-bold tracking-[0.16em] text-[#0f5e43] dark:text-emerald-300"
              >
                {initialPair.code}
              </div>
            </div>
          ) : (
            <div className="space-y-1.5 text-start">
              <label
                htmlFor="qr-manual-pair-code"
                className="block text-xs font-medium text-neutral-700 dark:text-neutral-200"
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
                className="w-full h-12 px-4 rounded-2xl bg-neutral-100/80 dark:bg-white/[0.06] border border-transparent focus:border-[#0f5e43] dark:focus:border-emerald-400 focus:bg-white dark:focus:bg-[#1c1c1e] focus:outline-none text-center font-mono text-lg font-bold tracking-[0.14em] text-neutral-900 dark:text-white transition-colors duration-150"
              />
            </div>
          )}

          {approvedMsg && (
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{approvedMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 text-start">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center gap-2 pt-2 border-t border-neutral-200/70 dark:border-white/10">
            <button
              type="submit"
              disabled={submitting || Boolean(approvedMsg)}
              className="flex-1 h-10 rounded-full bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-[13px] font-medium inline-flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{approvedMsg ? 'אושר בהצלחה!' : 'אשר כניסה למחשב'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCancel()}
              disabled={submitting}
              className="h-10 px-4 rounded-full bg-neutral-100 dark:bg-white/10 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/80 dark:hover:bg-white/15 transition-all duration-150 active:scale-[0.98]"
            >
              ביטול
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
