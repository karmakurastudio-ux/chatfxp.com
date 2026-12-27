import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  KeyRound,
  LogIn,
  Mail,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  isHoneypotRateLimited,
  recordHoneypotHit,
} from '../utils/honeypotGuard';
import { HoneypotWebsiteInput } from './auth/HoneypotWebsiteInput';

export interface LoginV3OtpUser {
  uid: string;
  email: string;
  displayName: string;
  authMethod: 'email_otp';
}

export interface LoginV3OtpSession {
  token: string;
  expiresAt: string;
  user: LoginV3OtpUser;
}

interface LoginV3ModalProps {
  open: boolean;
  signingInGoogle: boolean;
  onClose: () => void;
  onSignInGoogle: () => Promise<void>;
  onEmailPasswordAuth?: (payload: {
    mode: 'signin' | 'signup';
    email: string;
    password: string;
    displayName?: string;
    ageAttestation?: '13_17' | '18_plus';
    website?: string;
  }) => Promise<{ ok: boolean; error?: string; verificationPending?: boolean }>;
  onOtpAuthenticated: (session: LoginV3OtpSession) => void;
}

export function LoginV3Modal({
  open,
  signingInGoogle,
  onClose,
  onSignInGoogle,
  onEmailPasswordAuth,
  onOtpAuthenticated,
}: LoginV3ModalProps) {
  const [method, setMethod] = useState<'google' | 'password' | 'email_otp'>('google');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [password, setPassword] = useState('');
  const [ageAttestation, setAgeAttestation] = useState<'13_17' | '18_plus'>('18_plus');
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [previewCode, setPreviewCode] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState(0);
  // Invisible anti-scraper honeypot field (never visible or focusable by humans)
  const [honeypotTrap, setHoneypotTrap] = useState('');

  useEffect(() => {
    if (!open) {
      setErrorMsg('');
      setStatusMsg('');
      setPreviewCode(null);
      setStep('request');
      setCode('');
    }
  }, [open]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const id = window.setInterval(() => {
      setCooldownSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownSec]);

  if (!open) return null;

  const handleRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmedWebsite = honeypotTrap.trim();
    if (trimmedWebsite.length === 0 && isHoneypotRateLimited()) {
      setStatusMsg('הבקשה נקלטה במצב בדיקה. נא להמתין מספר דקות לפני ניסיון נוסף.');
      setErrorMsg('');
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setErrorMsg('נא להזין כתובת אימייל תקינה.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    setStatusMsg('');
    setPreviewCode(null);

    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, website: honeypotTrap }),
      });
      if (trimmedWebsite.length > 0) {
        recordHoneypotHit('hidden_form_field', 'login_v3_otp_request');
        setStatusMsg('הבקשה נקלטה במצב בדיקה. נא להמתין מספר דקות לפני ניסיון נוסף.');
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        messageHe?: string;
        deliveryChannel?: 'email' | 'preview';
        previewCode?: string;
      };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'לא ניתן היה לשלוח קוד אימות כרגע.');
        return;
      }
      setStatusMsg(data.messageHe || 'קוד אימות בן 6 ספרות נשלח לכתובת האימייל שלך.');
      if (data.deliveryChannel === 'preview' && data.previewCode) {
        setPreviewCode(data.previewCode);
      }
      setStep('verify');
      setCooldownSec(30);
    } catch {
      if (trimmedWebsite.length > 0) {
        recordHoneypotHit('hidden_form_field', 'login_v3_otp_request');
        setStatusMsg('הבקשה נקלטה במצב בדיקה. נא להמתין מספר דקות לפני ניסיון נוסף.');
        return;
      }
      setErrorMsg('שגיאת תקשורת מול השרת. נסה שוב בעוד רגע.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedWebsite = honeypotTrap.trim();
    const cleanCode = code.replace(/\D/g, '').slice(0, 6);
    if (cleanCode.length !== 6) {
      setErrorMsg('נא להזין קוד אימות בן 6 ספרות.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          code: cleanCode,
          displayName: displayName.trim().slice(0, 40),
          website: honeypotTrap,
        }),
      });
      if (trimmedWebsite.length > 0) {
        recordHoneypotHit('hidden_form_field', 'login_v3_otp_verify');
        setErrorMsg('לא ניתן היה לאמת את הקוד כרגע.');
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        token?: string;
        expiresAt?: string;
        user?: LoginV3OtpUser;
      };
      if (!res.ok || !data.ok || !data.token || !data.user) {
        setErrorMsg(data.error || 'הקוד שגוי או שפג תוקפו.');
        return;
      }
      onOtpAuthenticated({
        token: data.token,
        expiresAt: data.expiresAt || '',
        user: data.user,
      });
      onClose();
    } catch {
      setErrorMsg('לא ניתן היה לאמת את הקוד כרגע.');
    } finally {
      setSubmitting(false);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="כניסה לחשבון chatfxp"
      onClick={onClose}
      className="fixed inset-0 z-[120] bg-black/50 flex items-end sm:items-center justify-center pt-16 sm:pt-8 pb-0 sm:pb-4 px-0 sm:px-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[85vh] overflow-y-auto rounded-t-[24px] sm:rounded-[20px] bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 shadow-[0_24px_64px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.6)]"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-neutral-200/70 dark:border-white/10 flex items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0 text-start">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#0f5e43] dark:text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>כניסה בטוחה ומהירה</span>
            </div>
            <h2 className="font-display text-[17px] font-bold leading-[1.15] tracking-tight text-neutral-900 dark:text-white truncate">
              התחברות ל-chatfxp · ישראל והעולם
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור חלון כניסה"
            className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/80 dark:hover:bg-white/15 flex items-center justify-center transition-all duration-150 active:scale-[0.98] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Method Tabs — Native iOS Segmented Control */}
        <div className="p-5 space-y-4">
          <div className={`grid ${onEmailPasswordAuth ? 'grid-cols-3' : 'grid-cols-2'} gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-white/[0.08]`}>
            <button
              type="button"
              onClick={() => {
                setMethod('google');
                setErrorMsg('');
              }}
              className={`min-h-[36px] rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-[0.98] ${
                method === 'google'
                  ? 'bg-white dark:bg-[#2c2c2e] text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Google</span>
            </button>
            {onEmailPasswordAuth && (
              <button
                type="button"
                onClick={() => {
                  setMethod('password');
                  setErrorMsg('');
                }}
                className={`min-h-[36px] rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-[0.98] ${
                  method === 'password'
                    ? 'bg-white dark:bg-[#2c2c2e] text-neutral-900 dark:text-white shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>מייל וסיסמה</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMethod('email_otp');
                setErrorMsg('');
              }}
              className={`min-h-[36px] rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-[0.98] ${
                method === 'email_otp'
                  ? 'bg-white dark:bg-[#2c2c2e] text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>קוד למייל</span>
            </button>
          </div>

          {method === 'password' && onEmailPasswordAuth ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const trimmedWebsite = honeypotTrap.trim();
                if (trimmedWebsite.length === 0 && isHoneypotRateLimited()) {
                  setStatusMsg('הבקשה נקלטה במצב בדיקה. נא להמתין מספר דקות לפני ניסיון נוסף.');
                  setErrorMsg('');
                  return;
                }
                const cleanEmail = email.trim().toLowerCase();
                if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
                  setErrorMsg('נא להזין כתובת אימייל תקינה.');
                  return;
                }
                if (password.length < 6) {
                  setErrorMsg('הסיסמה חייבת להכיל לפחות 6 תווים.');
                  return;
                }
                if (authMode === 'signup' && !acceptedTerms) {
                  setErrorMsg('נא לאשר את תנאי השימוש, מדיניות הפרטיות וגיל 13+.');
                  return;
                }
                setSubmitting(true);
                setErrorMsg('');
                setStatusMsg('');
                const res = await onEmailPasswordAuth({
                  mode: authMode,
                  email: cleanEmail,
                  password,
                  displayName: displayName.trim().slice(0, 40),
                  ageAttestation: authMode === 'signup' ? ageAttestation : undefined,
                  website: honeypotTrap,
                });
                setSubmitting(false);
                if (trimmedWebsite.length > 0) {
                  recordHoneypotHit('hidden_form_field', `login_v3_${authMode}`);
                  setStatusMsg('הבקשה נקלטה במצב בדיקה. נא להמתין מספר דקות לפני ניסיון נוסף.');
                  setErrorMsg('');
                  return;
                }
                if (!res.ok) {
                  setErrorMsg(res.error || 'לא הצלחנו להתחבר כרגע.');
                  return;
                }
                if (res.verificationPending) {
                  setStatusMsg('שלחנו אליך מייל אימות! לאחר לחיצה על הקישור במייל, ניתן להתחבר מיד.');
                  setPassword('');
                  setAuthMode('signin');
                  return;
                }
                setPassword('');
                onClose();
              }}
              className="space-y-3 relative"
            >
              <HoneypotWebsiteInput value={honeypotTrap} onChange={setHoneypotTrap} />
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900 dark:text-white">
                  {authMode === 'signin' ? 'כניסה לחשבון קיים' : 'פתיחת חשבון חדש'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
                    setErrorMsg('');
                    setStatusMsg('');
                  }}
                  className="text-[#0f5e43] dark:text-emerald-300 font-semibold hover:underline"
                >
                  {authMode === 'signin' ? 'אין לך חשבון? הרשמה' : 'כבר רשום/ה? כניסה'}
                </button>
              </div>

              {authMode === 'signup' && (
                <input
                  type="text"
                  maxLength={40}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="שם תצוגה בקהילה"
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/85 dark:bg-[#071310]/85 border border-emerald-950/15 dark:border-emerald-200/20 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0f5e43]"
                />
              )}

              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/85 dark:bg-[#071310]/85 border border-emerald-950/15 dark:border-emerald-200/20 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0f5e43] text-left"
              />
              <input
                type="password"
                required
                minLength={6}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="סיסמה (לפחות 6 תווים)"
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/85 dark:bg-[#071310]/85 border border-emerald-950/15 dark:border-emerald-200/20 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0f5e43] text-left"
              />

              {authMode === 'signup' && (
                <div className="space-y-2 rounded-xl bg-white/60 dark:bg-[#071310]/60 border border-emerald-950/10 dark:border-emerald-200/15 p-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">קבוצת גיל (GDPR/תקן בינלאומי):</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setAgeAttestation('18_plus')}
                        className={`px-2 py-0.5 rounded-md font-semibold transition-colors ${
                          ageAttestation === '18_plus'
                            ? 'theme-accent-btn'
                            : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        18+
                      </button>
                      <button
                        type="button"
                        onClick={() => setAgeAttestation('13_17')}
                        className={`px-2 py-0.5 rounded-md font-semibold transition-colors ${
                          ageAttestation === '13_17'
                            ? 'theme-accent-btn'
                            : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        13–17
                      </button>
                    </div>
                  </div>
                  <label className="flex items-start gap-2 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer leading-snug">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-[#0f5e43] focus:ring-[#0f5e43]"
                    />
                    <span>
                      אני מאשר/ת שגילי 13 ומעלה ומסכים/ה לתנאי השימוש ומדיניות הפרטיות (GDPR / CCPA). ישלח מייל אימות לכתובתך.
                    </span>
                  </label>
                </div>
              )}

              {statusMsg && (
                <div className="rounded-xl bg-emerald-500/12 border border-emerald-600/25 px-3 py-2 text-xs text-emerald-900 dark:text-emerald-200">
                  {statusMsg}
                </div>
              )}

              {errorMsg && (
                <div className="rounded-xl bg-rose-500/12 border border-rose-600/25 px-3 py-2 text-xs text-rose-800 dark:text-rose-200">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] px-4 rounded-full bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-60 transition-all duration-150 active:scale-[0.98]"
              >
                <KeyRound className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'מתחבר...'
                    : authMode === 'signin'
                      ? 'התחבר עם מייל וסיסמה'
                      : 'צור חשבון חדש'}
                </span>
              </button>
            </form>
          ) : method === 'google' ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-neutral-50 dark:bg-white/[0.04] p-4 space-y-1.5 text-start">
                <div className="flex items-center gap-2 text-xs font-bold leading-[1.2] text-[#0f5e43] dark:text-emerald-400">
                  <Globe className="w-4 h-4 shrink-0" />
                  <span>כניסה אחת משותפת לכל המתחמים והיעדים</span>
                </div>
                <p className="text-xs leading-[1.5] text-neutral-600 dark:text-neutral-300">
                  הפרופיל, הדואר, ההתראות, תחומי העניין והדרכון הגלובלי מסונכרנים אוטומטית בין כל 19 המתחמים והחדרים החיים.
                </p>
              </div>

              <button
                type="button"
                disabled={signingInGoogle}
                onClick={async () => {
                  await onSignInGoogle();
                  onClose();
                }}
                className="w-full min-h-[44px] px-4 rounded-full bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-60 transition-all duration-150 active:scale-[0.98]"
              >
                <LogIn className="w-4 h-4" />
                <span>{signingInGoogle ? 'מתחבר עם Google...' : 'המשך עם חשבון Google'}</span>
              </button>

              <button
                type="button"
                onClick={() => setMethod('email_otp')}
                className="w-full text-center text-xs font-medium text-[#0f5e43] dark:text-emerald-400 hover:underline py-1 transition-colors duration-150"
              >
                אין לך גישה ל-Google? היכנס עם קוד חד-פעמי לאימייל ←
              </button>
            </div>
          ) : step === 'request' ? (
            <form onSubmit={handleRequestOtp} className="space-y-3.5 relative">
              <HoneypotWebsiteInput value={honeypotTrap} onChange={setHoneypotTrap} />
              <div className="space-y-1.5">
                <label
                  htmlFor="login-v3-email"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  כתובת אימייל לקבלת קוד בן 6 ספרות
                </label>
                <input
                  id="login-v3-email"
                  type="email"
                  required
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#071310] border border-[#e2e5dc] dark:border-[#1c352c] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0f5e43] dark:focus:border-emerald-400 text-left"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-v3-name"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  שם תצוגה בקהילה (אופציונלי)
                </label>
                <input
                  id="login-v3-name"
                  type="text"
                  maxLength={40}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="למשל: דניאל מישראל"
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-[#071310] border border-[#e2e5dc] dark:border-[#1c352c] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0f5e43] dark:focus:border-emerald-400"
                />
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] px-4 rounded-xl theme-gold-btn text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 transition-opacity"
              >
                <Mail className="w-4 h-4" />
                <span>{submitting ? 'שולח קוד אימות...' : 'שלח קוד חד-פעמי לאימייל'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-3.5 relative">
              <HoneypotWebsiteInput value={honeypotTrap} onChange={setHoneypotTrap} />
              <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                <span className="truncate">
                  נשלח אל <strong dir="ltr" className="text-slate-950 dark:text-white">{email}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStep('request');
                    setCode('');
                    setErrorMsg('');
                    setPreviewCode(null);
                  }}
                  className="inline-flex items-center gap-1 text-[#0f5e43] dark:text-emerald-400 font-semibold hover:underline shrink-0"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>שנה אימייל</span>
                </button>
              </div>

              {statusMsg && (
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{statusMsg}</span>
                </div>
              )}

              {previewCode && (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div className="text-xs text-amber-900 dark:text-amber-200">
                    <div className="font-bold">קוד אימות (מצב תצוגה מקדימה)</div>
                    <div className="text-[11px] opacity-85">הזן או לחץ להעתקה מהירה:</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCode(previewCode)}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-mono text-sm font-bold tracking-widest transition-colors"
                  >
                    {previewCode}
                  </button>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="login-v3-otp-code"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  קוד אימות (6 ספרות)
                </label>
                <input
                  id="login-v3-otp-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  dir="ltr"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-white dark:bg-[#071310] border border-[#e2e5dc] dark:border-[#1c352c] text-center font-mono text-xl font-bold tracking-[0.35em] text-slate-950 dark:text-white focus:outline-none focus:border-[#0f5e43] dark:focus:border-emerald-400"
                />
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || code.length !== 6}
                className="w-full min-h-[46px] px-4 rounded-xl theme-accent-btn text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-opacity"
              >
                <KeyRound className="w-4 h-4" />
                <span>{submitting ? 'מאמת קוד...' : 'אמת קוד והתחבר'}</span>
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-slate-500 dark:text-slate-400">הקוד תקף ל-10 דקות בלבד</span>
                <button
                  type="button"
                  disabled={cooldownSec > 0 || submitting}
                  onClick={() => void handleRequestOtp()}
                  className="inline-flex items-center gap-1 font-semibold text-[#0f5e43] dark:text-emerald-400 disabled:opacity-50 hover:underline"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{cooldownSec > 0 ? `שלח שוב (${cooldownSec}ש׳)` : 'שלח קוד חדש'}</span>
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
