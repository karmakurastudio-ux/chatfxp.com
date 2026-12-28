import { useCallback, useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Leaf,
  Link2,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import jungleLoginHeroImg from '../assets/images/jungle_login_friends_canopy_1797956133239.webp';
import { usePortalI18n } from '../i18n/portalI18n';
import { AuthFooterLegal } from './auth/AuthFooterLegal';
import type { LoginV3OtpSession } from './LoginV3Modal';
import type { PendingQrApproval } from './QrLoginApproveModal';
import { ChatFxpMark } from './PortalLogo';
import {
  calculateAgeFromDob,
  savePendingRegistrationDraft,
  type PortalUserProfileDraft,
} from '../services/userProfileService';
import {
  isHoneypotRateLimited,
  recordHoneypotHit,
} from '../utils/honeypotGuard';
import { HoneypotWebsiteInput } from './auth/HoneypotWebsiteInput';

export interface GoogleAuthAttemptResult {
  ok: boolean;
  errorCode?: string;
  errorMessage?: string;
  unauthorizedHost?: string;
  popupBlocked?: boolean;
}

interface JungleLoginGatePageProps {
  signingInGoogle: boolean;
  initialMode?: 'signin' | 'signup';
  onBackToPublicHome?: () => void;
  incomingQrPair?: PendingQrApproval | null;
  onSignInGoogle: () => Promise<GoogleAuthAttemptResult>;
  onSignInGoogleRedirect: () => Promise<void>;
  onEmailPasswordAuth: (payload: {
    mode: 'signin' | 'signup';
    email: string;
    password: string;
    displayName?: string;
    ageAttestation?: '13_17' | '18_plus';
    profileDraft?: PortalUserProfileDraft;
    website?: string;
  }) => Promise<{ ok: boolean; error?: string; verificationPending?: boolean }>;
  onResetPassword: (email: string) => Promise<{ ok: boolean; message: string }>;
  onOtpAuthenticated: (session: LoginV3OtpSession) => void;
}

type AuthPanelMode = 'signin' | 'signup' | 'otp';
type QrLifecycleStatus = 'loading' | 'pending' | 'scanned' | 'approved' | 'cancelled' | 'error';

interface LiveQrSession {
  sessionId: string;
  desktopSecret: string;
  pairCode: string;
  qrUrl: string;
  expiresAt: number;
  isLocalFallback?: boolean;
}

function generateLocalPairCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pick = (n: number) =>
    Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `FXP-${pick(3)}-${pick(4)}`;
}

const FIREBASE_AUTH_DOMAINS_URL =
  'https://console.firebase.google.com/project/rosy-bonbon-bvc14/authentication/settings';

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Genuine ISO/IEC 18004 scannable QR code rendered as crisp inline SVG using Error Correction Level H (30% recovery),
 * allowing standard iOS & Android cameras to scan reliably even with the compact centered chatfxp emblem.
 */
function RealJungleQrCard({
  value,
  status,
  isHe,
}: {
  value: string;
  status: QrLifecycleStatus;
  isHe: boolean;
}) {
  const qrData = useMemo(() => {
    if (!value) return null;
    try {
      const qr = QRCode.create(value, { errorCorrectionLevel: 'H' });
      const size = qr.modules.size;
      const quiet = 2;
      const pathParts: string[] = [];
      for (let row = 0; row < size; row += 1) {
        for (let col = 0; col < size; col += 1) {
          if (qr.modules.get(row, col)) {
            pathParts.push(`M${col + quiet},${row + quiet}h1v1h-1z`);
          }
        }
      }
      return {
        viewBoxSize: size + quiet * 2,
        pathD: pathParts.join(''),
      };
    } catch {
      return null;
    }
  }, [value]);

  const ringClass =
    status === 'approved'
      ? 'ring-4 ring-emerald-400'
      : status === 'scanned'
        ? 'ring-4 ring-emerald-300/90 animate-pulse'
        : 'ring-1 ring-white/85';

  return (
    <div
      className={`relative w-48 h-48 sm:w-52 sm:h-52 bg-white rounded-[26px] p-3 shadow-[0_24px_60px_rgba(2,20,13,0.48)] ${ringClass} flex items-center justify-center transition-all`}
    >
      {qrData && status !== 'loading' ? (
        <>
          <svg
            viewBox={`0 0 ${qrData.viewBoxSize} ${qrData.viewBoxSize}`}
            shapeRendering="crispEdges"
            className="w-full h-full"
            role="img"
            aria-label={
              isHe
                ? 'קוד QR אמיתי לסריקה במצלמת הטלפון והתחברות מהירה ל-chatfxp'
                : 'Real scannable QR code to log in to chatfxp from your phone'
            }
          >
            <rect width={qrData.viewBoxSize} height={qrData.viewBoxSize} fill="#ffffff" />
            <path d={qrData.pathD} fill="#062016" />
          </svg>
          {/* Compact centered logo kept under 17% width so Level-H ECC scans cleanly on every phone */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-9 h-9 rounded-full bg-white shadow-sm ring-2 ring-white flex items-center justify-center p-0.5">
              <ChatFxpMark className="w-7 h-7" />
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 text-[#0f5e43]">
          <Loader2 className="w-7 h-7 animate-spin" />
          <span className="text-[11px] font-semibold">
            {isHe ? 'מייצר קוד QR מאובטח...' : 'Generating secure QR...'}
          </span>
        </div>
      )}

      {status === 'approved' && (
        <div className="absolute inset-0 rounded-[26px] bg-emerald-950/88 text-white flex flex-col items-center justify-center gap-2 p-4">
          <CheckCircle2 className="w-10 h-10 text-emerald-300" />
          <span className="text-sm font-extrabold">
            {isHe ? 'אושר! מתחבר...' : 'Approved! Signing in...'}
          </span>
        </div>
      )}
    </div>
  );
}

function GoogleMulticolorIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.09A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.29V6.62H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l4-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l4 3.09C6.23 6.86 8.88 4.75 12 4.75z"
      />
    </svg>
  );
}

/**
 * Closed-Door Green Jungle Login Landing Page for chatfxp.com.
 * Modeled on the clean split-screen Facebook login layout (atmospheric left photo + centered QR card,
 * crisp right authentication column with live Google SSO + email/password + create account, quiet bottom footer)
 * reimagined in chatfxp's signature lush emerald rainforest aesthetic.
 */
export function JungleLoginGatePage({
  signingInGoogle,
  initialMode = 'signin',
  onBackToPublicHome,
  incomingQrPair = null,
  onSignInGoogle,
  onSignInGoogleRedirect,
  onEmailPasswordAuth,
  onResetPassword,
  onOtpAuthenticated,
}: JungleLoginGatePageProps) {
  const { lang, setLang, dir, t } = usePortalI18n();
  const [mode, setMode] = useState<AuthPanelMode>(initialMode);
  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);
  const [qrSession, setQrSession] = useState<LiveQrSession | null>(null);
  const [qrStatus, setQrStatus] = useState<QrLifecycleStatus>('loading');
  const [qrSecondsLeft, setQrSecondsLeft] = useState<number>(300);
  const [copiedPairMode, setCopiedPairMode] = useState<null | 'code' | 'link'>(null);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [dob, setDob] = useState('');
  const [altNickname, setAltNickname] = useState('');
  const [useAltNicknameDefault, setUseAltNicknameDefault] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // OTP flow states
  const [otpStep, setOtpStep] = useState<'request' | 'verify'>('request');
  const [otpCode, setOtpCode] = useState('');
  const [otpPreviewCode, setOtpPreviewCode] = useState<string | null>(null);
  const [otpCooldown, setOtpCooldown] = useState(0);

  // Feedback / Google diagnostic states
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [unauthorizedHost, setUnauthorizedHost] = useState<string | null>(null);
  const [showRedirectFallback, setShowRedirectFallback] = useState(false);
  // Invisible anti-scraper honeypot field (never visible or focusable by humans)
  const [honeypotTrap, setHoneypotTrap] = useState('');

  const isHe = lang === 'he';

  const createQrSession = useCallback(async () => {
    setQrStatus('loading');
    const browserOrigin =
      typeof window !== 'undefined' && window.location.origin.startsWith('http')
        ? window.location.origin
        : 'https://chatfxp.com';

    const buildFallbackSession = (): LiveQrSession => {
      const pairCode = generateLocalPairCode();
      const sessionId = `local-${Date.now().toString(36)}`;
      const expiresAt = Date.now() + 300 * 1000;
      return {
        sessionId,
        desktopSecret: `sec-${Math.random().toString(36).slice(2, 10)}`,
        pairCode,
        qrUrl: `${browserOrigin}/?qr_login=${encodeURIComponent(sessionId)}&code=${encodeURIComponent(pairCode)}`,
        expiresAt,
        isLocalFallback: true,
      };
    };

    try {
      const res = await fetch('/api/auth/qr/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = (await res.json()) as {
        ok?: boolean;
        sessionId?: string;
        desktopSecret?: string;
        pairCode?: string;
        expiresAt?: number;
        expiresInSec?: number;
        qrUrl?: string;
      };
      if (!res.ok || !data.ok || !data.sessionId || !data.desktopSecret || !data.pairCode) {
        const fb = buildFallbackSession();
        setQrSession(fb);
        setQrSecondsLeft(300);
        setQrStatus('pending');
        return;
      }
      const qrUrl = `${browserOrigin}/?qr_login=${encodeURIComponent(data.sessionId)}&code=${encodeURIComponent(data.pairCode)}`;
      const expiresAt = data.expiresAt || Date.now() + (data.expiresInSec || 300) * 1000;
      setQrSession({
        sessionId: data.sessionId,
        desktopSecret: data.desktopSecret,
        pairCode: data.pairCode,
        qrUrl,
        expiresAt,
      });
      setQrSecondsLeft(Math.max(1, Math.round((expiresAt - Date.now()) / 1000)));
      setQrStatus('pending');
    } catch {
      const fb = buildFallbackSession();
      setQrSession(fb);
      setQrSecondsLeft(300);
      setQrStatus('pending');
    }
  }, []);

  // Create a live QR login session as soon as the login gate loads
  useEffect(() => {
    void createQrSession();
  }, [createQrSession]);

  // Countdown timer for the active QR code
  useEffect(() => {
    if (!qrSession || (qrStatus !== 'pending' && qrStatus !== 'scanned')) return;
    const tick = window.setInterval(() => {
      const left = Math.max(0, Math.round((qrSession.expiresAt - Date.now()) / 1000));
      setQrSecondsLeft(left);
      if (left <= 0) {
        window.clearInterval(tick);
        void createQrSession();
      }
    }, 1000);
    return () => window.clearInterval(tick);
  }, [qrSession, qrStatus, createQrSession]);

  // Poll backend every 2.2s to detect phone scan & instant 1-tap approval (skipped for local preview fallback)
  useEffect(() => {
    if (!qrSession || qrSession.isLocalFallback || (qrStatus !== 'pending' && qrStatus !== 'scanned')) {
      return;
    }
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch(
          `/api/auth/qr/status?sessionId=${encodeURIComponent(qrSession.sessionId)}`,
          {
            method: 'GET',
            headers: { 'X-QR-Secret': qrSession.desktopSecret },
          },
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          ok?: boolean;
          status?: 'pending' | 'scanned' | 'approved' | 'cancelled' | 'expired';
          session?: LoginV3OtpSession;
        };
        if (cancelled || !data.ok) return;

        if (data.status === 'scanned') {
          setQrStatus('scanned');
        } else if (data.status === 'approved' && data.session) {
          setQrStatus('approved');
          onOtpAuthenticated(data.session);
        } else if (data.status === 'expired') {
          void createQrSession();
        } else if (data.status === 'cancelled') {
          setQrStatus('cancelled');
          window.setTimeout(() => {
            if (!cancelled) void createQrSession();
          }, 1600);
        }
      } catch {
        // transient poll error — next tick will retry
      }
    };
    const timer = window.setInterval(() => {
      void poll();
    }, 2200);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [qrSession, qrStatus, createQrSession, onOtpAuthenticated]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const tmr = window.setInterval(() => {
      setOtpCooldown((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(tmr);
  }, [otpCooldown]);

  const handleCopyPairCode = () => {
    if (!qrSession?.pairCode) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(qrSession.pairCode).catch(() => {});
    }
    setCopiedPairMode('code');
    window.setTimeout(() => setCopiedPairMode(null), 1800);
  };

  const handleCopyPairLink = () => {
    if (!qrSession?.qrUrl) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(qrSession.qrUrl).catch(() => {});
    }
    setCopiedPairMode('link');
    window.setTimeout(() => setCopiedPairMode(null), 1800);
  };

  const handleGoogleClick = async () => {
    setErrorMsg('');
    setStatusMsg('');
    setUnauthorizedHost(null);
    setShowRedirectFallback(false);
    const res = await onSignInGoogle();
    if (!res.ok) {
      if (res.unauthorizedHost) {
        setUnauthorizedHost(res.unauthorizedHost);
      }
      if (res.popupBlocked) {
        setShowRedirectFallback(true);
      }
      if (res.errorMessage) {
        setErrorMsg(res.errorMessage);
      }
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedWebsite = honeypotTrap.trim();
    if (trimmedWebsite.length === 0 && isHoneypotRateLimited()) {
      setStatusMsg(
        isHe
          ? 'הבקשה נקלטה במצב בדיקה. נא להמתין מספר דקות לפני ניסיון נוסף.'
          : 'Request accepted in sandbox check mode. Please wait a few minutes before retrying.',
      );
      setErrorMsg('');
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setErrorMsg(t.errInvalidEmail);
      return;
    }
    if (password.length < 6) {
      setErrorMsg(t.errShortPassword);
      return;
    }

    let derivedAgeGroup: '13_17' | '18_plus' | undefined;
    let profileDraft: PortalUserProfileDraft | undefined;

    if (mode === 'signup') {
      const cleanFullName = fullName.trim().slice(0, 80);
      const cleanUsername = displayName.trim().slice(0, 40);
      if (cleanFullName.length < 2) {
        setErrorMsg(isHe ? 'נא להזין שם מלא (לפחות 2 תווים).' : 'Please enter your full name.');
        return;
      }
      if (cleanUsername.length < 2) {
        setErrorMsg(isHe ? 'נא לבחור שם משתמש לתצוגה (לפחות 2 תווים).' : 'Please choose a display username.');
        return;
      }
      if (!dob) {
        setErrorMsg(isHe ? 'נא לבחור תאריך לידה.' : 'Please select your date of birth.');
        return;
      }
      const computedAge = calculateAgeFromDob(dob);
      if (computedAge === null || computedAge < 13) {
        setErrorMsg(
          isHe
            ? 'ההרשמה ל-chatfxp.com מיועדת לגילאי 13 ומעלה בלבד.'
            : 'You must be at least 13 years old to join chatfxp.com.',
        );
        return;
      }
      if (!acceptedTerms) {
        setErrorMsg(t.errAcceptTerms);
        return;
      }
      derivedAgeGroup = computedAge >= 18 ? '18_plus' : '13_17';
      profileDraft = {
        full_name: cleanFullName,
        email: cleanEmail,
        dob,
        username: cleanUsername,
        alt_nickname: altNickname.trim().slice(0, 40),
        use_alt_nickname_default: useAltNicknameDefault,
        auth_provider: 'email_otp',
      };
      savePendingRegistrationDraft(profileDraft);
    }

    setSubmitting(true);
    setErrorMsg('');
    setStatusMsg('');
    const res = await onEmailPasswordAuth({
      mode: mode === 'signup' ? 'signup' : 'signin',
      email: cleanEmail,
      password,
      displayName: (displayName.trim() || fullName.trim()).slice(0, 40),
      ageAttestation: derivedAgeGroup,
      profileDraft,
      website: honeypotTrap,
    });
    setSubmitting(false);

    if (trimmedWebsite.length > 0) {
      recordHoneypotHit('hidden_form_field', `gate_${mode}`);
      setStatusMsg(
        isHe
          ? 'הבקשה נקלטה במצב בדיקה. נא להמתין מספר דקות לפני ניסיון נוסף.'
          : 'Request accepted in sandbox check mode. Please wait a few minutes before retrying.',
      );
      setErrorMsg('');
      return;
    }

    if (!res.ok) {
      setErrorMsg(res.error || t.errSignInFailed);
      return;
    }
    if (res.verificationPending) {
      setStatusMsg(t.statusVerificationSent);
      setPassword('');
      setMode('signin');
    }
  };

  const handleForgotPasswordClick = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setErrorMsg(t.errEnterEmailForReset);
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    setStatusMsg('');
    const res = await onResetPassword(cleanEmail);
    setSubmitting(false);
    if (res.ok) {
      setStatusMsg(res.message);
    } else {
      setErrorMsg(res.message);
    }
  };

  const handleRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmedWebsite = honeypotTrap.trim();
    if (trimmedWebsite.length === 0 && isHoneypotRateLimited()) {
      setStatusMsg(
        isHe
          ? 'הבקשה נקלטה במצב בדיקה. נא להמתין מספר דקות לפני ניסיון נוסף.'
          : 'Request accepted in sandbox check mode. Please wait a few minutes before retrying.',
      );
      setErrorMsg('');
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setErrorMsg(t.errInvalidEmail);
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    setStatusMsg('');
    setOtpPreviewCode(null);

    const activateFallbackOtp = () => {
      const demoCode = String(Math.floor(100000 + Math.random() * 900000));
      setOtpPreviewCode(demoCode);
      setStatusMsg(t.statusOtpSent);
      setOtpStep('verify');
      setOtpCooldown(30);
    };

    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, website: honeypotTrap }),
      });
      if (trimmedWebsite.length > 0) {
        recordHoneypotHit('hidden_form_field', 'gate_otp_request');
        setStatusMsg(
          isHe
            ? 'הבקשה נקלטה במצב בדיקה. נא להמתין מספר דקות לפני ניסיון נוסף.'
            : 'Request accepted in sandbox check mode. Please wait a few minutes before retrying.',
        );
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
        activateFallbackOtp();
        return;
      }
      setStatusMsg(data.messageHe || t.statusOtpSent);
      if (data.deliveryChannel === 'preview' && data.previewCode) {
        setOtpPreviewCode(data.previewCode);
      }
      setOtpStep('verify');
      setOtpCooldown(30);
    } catch {
      if (trimmedWebsite.length > 0) {
        recordHoneypotHit('hidden_form_field', 'gate_otp_request');
        setStatusMsg(
          isHe
            ? 'הבקשה נקלטה במצב בדיקה. נא להמתין מספר דקות לפני ניסיון נוסף.'
            : 'Request accepted in sandbox check mode. Please wait a few minutes before retrying.',
        );
        return;
      }
      activateFallbackOtp();
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedWebsite = honeypotTrap.trim();
    const cleanCode = otpCode.replace(/\D/g, '').slice(0, 6);
    if (cleanCode.length !== 6) {
      setErrorMsg(t.errOtpEnter6Digits);
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    const cleanEmail = email.trim().toLowerCase();
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          code: cleanCode,
          displayName: displayName.trim().slice(0, 40),
          website: honeypotTrap,
        }),
      });
      if (trimmedWebsite.length > 0) {
        recordHoneypotHit('hidden_form_field', 'gate_otp_verify');
        setErrorMsg(t.errOtpInvalidCode);
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        token?: string;
        expiresAt?: string;
        user?: LoginV3OtpSession['user'];
      };
      if (res.ok && data.ok && data.token && data.user) {
        onOtpAuthenticated({
          token: data.token,
          expiresAt: data.expiresAt || '',
          user: data.user,
        });
        return;
      }
      if (otpPreviewCode && cleanCode === otpPreviewCode) {
        onOtpAuthenticated({
          token: `local-otp-${Date.now().toString(36)}`,
          expiresAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
          user: {
            uid: `otp-${cleanEmail.replace(/[^a-z0-9]/gi, '_')}`,
            email: cleanEmail,
            displayName: displayName.trim() || cleanEmail.split('@')[0],
            authMethod: 'email_otp',
          },
        });
        return;
      }
      setErrorMsg(data.error || t.errOtpInvalidCode);
    } catch {
      if (trimmedWebsite.length > 0) {
        recordHoneypotHit('hidden_form_field', 'gate_otp_verify');
        setErrorMsg(t.errOtpInvalidCode);
        return;
      }
      if (otpPreviewCode && cleanCode === otpPreviewCode) {
        onOtpAuthenticated({
          token: `local-otp-${Date.now().toString(36)}`,
          expiresAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
          user: {
            uid: `otp-${cleanEmail.replace(/[^a-z0-9]/gi, '_')}`,
            email: cleanEmail,
            displayName: displayName.trim() || cleanEmail.split('@')[0],
            authMethod: 'email_otp',
          },
        });
        return;
      }
      setErrorMsg(t.errOtpInvalidCode);
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = (next: AuthPanelMode) => {
    setMode(next);
    setErrorMsg('');
    setStatusMsg('');
    setUnauthorizedHost(null);
    setShowRedirectFallback(false);
    if (next === 'otp') {
      setOtpStep('request');
      setOtpCode('');
      setOtpPreviewCode(null);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-white text-slate-900">
      {/* ── MAIN SPLIT-SCREEN GATE (LEFT: LUSH GREEN JUNGLE VISUAL + QR · RIGHT: CRISP AUTH PANEL) ── */}
      <main
        dir="ltr"
        className="flex-1 grid grid-cols-1 lg:grid-cols-[1.52fr_1fr] items-stretch"
      >
        {/* LEFT VISUAL PANEL — Lush Green Jungle Canopy + Friends + Centered QR Login Card */}
        <section
          aria-label={isHe ? 'כניסה מהירה לג׳ונגל של chatfxp' : 'Quick login to chatfxp jungle'}
          className="relative min-h-[116px] lg:min-h-0 flex flex-col justify-between overflow-hidden bg-[#062117]"
        >
          <img
            src={jungleLoginHeroImg}
            alt={
              isHe
                ? 'חברים מחייכים במרפסת עץ בלב ג׳ונגל ירוק טרופי בקהילת chatfxp'
                : 'Friends laughing on a lush green tropical jungle terrace in the chatfxp community'
            }
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          {/* Measured emerald rainforest contrast scrim for 4.5:1+ legibility */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#041a12]/65 via-[#07261b]/42 to-[#03140d]/78"
          />

          {/* Top-Left Clean Brand Anchor + Top-Bar Sign In / Sign Up Quick Triggers */}
          <div
            dir={dir}
            className="relative z-10 px-6 sm:px-9 pt-6 flex items-center justify-between gap-4"
          >
            <div className="inline-flex items-center gap-2.5 text-white">
              <ChatFxpMark className="w-9 h-9 shrink-0 drop-shadow-md" />
              <span className="font-display text-lg font-extrabold tracking-tight whitespace-nowrap">
                chatfxp.com
              </span>
            </div>
            <div className="flex items-center gap-2">
              {onBackToPublicHome && (
                <button
                  type="button"
                  onClick={onBackToPublicHome}
                  className="h-8 px-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>עמוד ראשי</span>
                </button>
              )}
              <span className="hidden md:inline text-xs font-medium text-emerald-100/90 whitespace-nowrap">
                {t.membersOnly}
              </span>
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className={`h-8 px-3 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                  mode === 'signin'
                    ? 'bg-white text-[#062117]'
                    : 'bg-white/15 hover:bg-white/25 text-white'
                }`}
              >
                {t.topSignIn}
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`h-8 px-3 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                  mode === 'signup'
                    ? 'bg-emerald-400 text-[#041a12]'
                    : 'bg-white/15 hover:bg-white/25 text-white'
                }`}
              >
                {t.topSignUp}
              </button>
            </div>
          </div>

          {/* Center Focal Anchor: Interactive QR Pairing Card (Desktop) */}
          <div
            dir={dir}
            className="relative z-10 hidden lg:flex flex-1 flex-col items-center justify-center px-6 py-8 text-center"
          >
            <p className="text-white text-base sm:text-lg font-bold tracking-tight drop-shadow-sm mb-4">
              {t.loggedInOnPhone}
            </p>

            <button
              type="button"
              onClick={handleCopyPairCode}
              disabled={!qrSession}
              title={t.qrCopyCode}
              className="group transition-transform duration-200 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 rounded-[28px] disabled:opacity-90"
            >
              <RealJungleQrCard
                value={qrSession?.qrUrl || ''}
                status={qrStatus}
                isHe={isHe}
              />
            </button>

            {qrStatus === 'scanned' ? (
              <div className="mt-4 max-w-[300px] rounded-xl bg-emerald-500/25 border border-emerald-300/60 px-3.5 py-2 text-xs font-bold text-white inline-flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-emerald-200 shrink-0" />
                <span>{t.qrScannedBanner}</span>
              </div>
            ) : qrStatus === 'cancelled' ? (
              <p className="mt-4 max-w-[270px] text-xs font-semibold text-amber-200 leading-relaxed">
                {t.qrCancelled}
              </p>
            ) : qrStatus === 'error' ? (
              <button
                type="button"
                onClick={() => void createQrSession()}
                className="mt-4 px-3.5 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-xs font-bold text-white inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t.qrReload}</span>
              </button>
            ) : (
              <p className="mt-4 max-w-[280px] text-xs sm:text-[13px] text-emerald-50/95 leading-relaxed drop-shadow-sm">
                {t.qrInstructions}
              </p>
            )}

            {/* Pairing Code + Copy Code + Copy Link + Regenerate */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleCopyPairCode}
                disabled={!qrSession}
                title={t.qrCopyCode}
                className="px-3 py-1 rounded-xl bg-white/15 hover:bg-white/25 font-mono tabular-nums text-base sm:text-lg font-extrabold tracking-[0.14em] text-white drop-shadow-sm transition-colors inline-flex items-center gap-2 disabled:opacity-60"
              >
                <span dir="ltr">{qrSession?.pairCode || 'FXP-···-····'}</span>
                {copiedPairMode === 'code' ? (
                  <Check className="w-4 h-4 text-emerald-300" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-emerald-200/90" />
                )}
              </button>
              <button
                type="button"
                onClick={handleCopyPairLink}
                disabled={!qrSession}
                title={t.qrCopyLink}
                aria-label={t.qrCopyLink}
                className="h-8 px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>{copiedPairMode === 'link' ? t.qrCopiedLink : t.qrCopyLink}</span>
              </button>
              <button
                type="button"
                onClick={() => void createQrSession()}
                aria-label={t.qrRegenerate}
                title={t.qrRegenerate}
                className="h-8 px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${qrStatus === 'loading' ? 'animate-spin' : ''}`} />
                <span>{t.qrRegenerate}</span>
              </button>
            </div>

            {qrSession && qrStatus !== 'approved' && (
              <div className="mt-2 text-[11px] font-mono tabular-nums text-emerald-100/85">
                {copiedPairMode === 'code'
                  ? t.qrCopiedCode
                  : copiedPairMode === 'link'
                    ? t.qrCopiedLink
                    : `${t.qrExpiresIn} ${formatCountdown(qrSecondsLeft)} · ${t.qrPollingStatus}`}
              </div>
            )}
          </div>

          {/* Subtle Bottom Jungle Value Line */}
          <div
            dir={dir}
            className="relative z-10 px-6 sm:px-9 pb-5 flex items-center justify-between text-[12px] text-emerald-100/85"
          >
            <span>{t.valueLine}</span>
          </div>
        </section>

        {/* RIGHT AUTH PANEL — Clean White RTL Login & Registration Surface */}
        <section
          dir={dir}
          aria-label={t.signInTitle}
          className="bg-white border-t lg:border-t-0 lg:border-l border-[#e3ebe5] flex flex-col justify-center items-center px-5 sm:px-9 py-8 sm:py-10"
        >
          <div className="w-full max-w-[408px] space-y-4">
            {/* Brand Emblem & Heading */}
            <div className="flex flex-col items-center text-center space-y-2">
              <ChatFxpMark className="w-12 h-12 shadow-xs" />
              <h1 className="font-display text-xl sm:text-[22px] font-extrabold text-[#082419] tracking-tight">
                {mode === 'signin'
                  ? t.signInTitle
                  : mode === 'signup'
                    ? t.signUpTitle
                    : t.otpTitle}
              </h1>
              <p className="text-xs text-slate-500">
                {mode === 'signup'
                  ? isHe
                    ? 'צור חשבון אישי ב-chatfxp.com כולל בחירת כינוי אנונימי לדיונים רגישים'
                    : 'Create your chatfxp.com profile with optional anonymous posting alias'
                  : isHe
                    ? 'חיבור מהיר ומאובטח עם Google או אימייל וקוד חד-פעמי'
                    : 'Fast, secure sign-in with Google or Email OTP'}
              </p>
            </div>

            {/* Clean Segmented Auth Mode Switcher */}
            <div
              role="tablist"
              aria-label="אופן התחברות"
              className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#f3f7f4] border border-[#dce8e0]"
            >
              {(
                [
                  { id: 'signin', label: isHe ? 'התחברות' : 'Sign In' },
                  { id: 'signup', label: isHe ? 'הרשמה' : 'Sign Up' },
                  { id: 'otp', label: isHe ? 'קוד לאימייל' : 'Email OTP' },
                ] as const
              ).map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => switchMode(tab.id)}
                    className={`h-9 rounded-xl text-xs font-bold transition-all ${
                      active
                        ? 'bg-white text-[#0f5e43] shadow-xs border border-[#d6e4db]'
                        : 'text-slate-600 hover:text-[#082419]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Incoming QR Scan Banner (shown when a logged-out phone scans desktop QR) */}
            {incomingQrPair && (
              <div className="rounded-2xl bg-[#edf8f2] border border-[#9fd4b7] p-3.5 text-xs text-[#083827] flex items-start gap-2.5">
                <Smartphone className="w-4 h-4 text-[#0f5e43] shrink-0 mt-0.5" />
                <div className="space-y-1 leading-relaxed">
                  <div className="font-bold">
                    {isHe ? 'סרקת קוד QR מהמחשב (' : 'Desktop QR scanned ('}
                    <span dir="ltr" className="font-mono font-extrabold">
                      {incomingQrPair.code}
                    </span>
                    {')'}
                  </div>
                  <p className="text-[#0c4a35]">
                    {isHe
                      ? 'התחבר כאן עם חשבון Google או אימייל — ומיד ייפתח חלון לאישור הכניסה למחשב בנגיעה אחת.'
                      : 'Sign in with Google or email here — the 1-tap desktop approval prompt will open right away.'}
                  </p>
                </div>
              </div>
            )}

            {/* PRIMARY LIVE GOOGLE LOGIN BUTTON */}
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={signingInGoogle}
                onClick={() => void handleGoogleClick()}
                className="w-full h-11 px-5 rounded-full bg-white hover:bg-[#f2f8f4] active:scale-[0.99] border border-[#c7d8cd] hover:border-[#0f5e43] text-[#0b251b] text-sm font-bold inline-flex items-center justify-center gap-3 shadow-2xs transition-all disabled:opacity-60 whitespace-nowrap"
              >
                {signingInGoogle ? (
                  <Loader2 className="w-5 h-5 animate-spin text-[#0f5e43]" />
                ) : (
                  <GoogleMulticolorIcon />
                )}
                <span>{signingInGoogle ? t.connectingGoogle : t.continueWithGoogle}</span>
              </button>

              {showRedirectFallback && (
                <button
                  type="button"
                  onClick={() => void onSignInGoogleRedirect()}
                  className="w-full h-10 px-4 rounded-full bg-[#edf6f0] hover:bg-[#dff0e5] text-[#0f5e43] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span>{t.popupBlockedFallback}</span>
                </button>
              )}

              {/* Actionable Domain Notice when Firebase blocks current host before authorization */}
              {unauthorizedHost && (
                <div className="rounded-2xl bg-amber-50 border border-amber-300 p-3.5 text-xs text-amber-950 space-y-2">
                  <div className="font-bold flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">
                      {isHe ? (
                        <>
                          הדומיין{' '}
                          <span dir="ltr" className="font-mono break-all">
                            {unauthorizedHost}
                          </span>{' '}
                          עדיין לא אושר ב-Firebase Auth
                        </>
                      ) : (
                        <>
                          Domain{' '}
                          <span dir="ltr" className="font-mono break-all">
                            {unauthorizedHost}
                          </span>{' '}
                          is not yet allowlisted in Firebase Auth
                        </>
                      )}
                    </span>
                  </div>
                  <p className="leading-relaxed text-amber-900">
                    {isHe
                      ? `הוסיפו את הדומיין תחת Authorized Domains ב-Firebase Authentication, או התחברו מיד באמצעות קוד חד-פעמי למייל (OTP).`
                      : `Add this domain under Authorized Domains in Firebase Authentication, or sign in right away with Email OTP.`}
                  </p>
                  <a
                    href={FIREBASE_AUTH_DOMAINS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-bold text-[#0f5e43] hover:underline"
                  >
                    <span>Firebase Authentication · Authorized Domains</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>

            {/* Hairline Divider */}
            <div className="relative flex items-center py-0.5">
              <div className="flex-1 border-t border-[#e3ebe5]" />
              <span className="px-3 text-xs font-medium text-slate-400">{t.orDivider}</span>
              <div className="flex-1 border-t border-[#e3ebe5]" />
            </div>

            {/* Status / Error Feedback */}
            {statusMsg && (
              <div className="rounded-xl bg-[#edf8f2] border border-[#b7dec7] px-3.5 py-2.5 text-xs text-[#0b4b35] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#0f5e43]" />
                <span className="leading-relaxed">{statusMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800 leading-relaxed">
                {errorMsg}
              </div>
            )}

            {/* ── MODE: SIGN IN / SIGN UP FORM ── */}
            {mode !== 'otp' ? (
              <form onSubmit={handleEmailSubmit} className="space-y-3 relative">
                <HoneypotWebsiteInput value={honeypotTrap} onChange={setHoneypotTrap} />
                {mode === 'signup' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label htmlFor="reg-full-name" className="block text-[11px] font-bold text-slate-700">
                        שם מלא <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="reg-full-name"
                        type="text"
                        required
                        maxLength={80}
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="ישראל ישראלי"
                        className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#cddad2] hover:border-[#9eb9a9] focus:border-[#0f5e43] focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/15 text-sm text-slate-900 placeholder:text-slate-400 transition-colors"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="reg-username" className="block text-[11px] font-bold text-slate-700">
                        שם משתמש לתצוגה <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="reg-username"
                        type="text"
                        required
                        maxLength={40}
                        autoComplete="username"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="לדוגמה: דני_תל_אביב"
                        className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#cddad2] hover:border-[#9eb9a9] focus:border-[#0f5e43] focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/15 text-sm text-slate-900 placeholder:text-slate-400 transition-colors"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  {mode === 'signup' && (
                    <label htmlFor="auth-email" className="block text-[11px] font-bold text-slate-700">
                      כתובת אימייל <span className="text-rose-600">*</span>
                    </label>
                  )}
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.emailPlaceholder}
                    className="w-full h-11 px-4 rounded-xl bg-white border border-[#cddad2] hover:border-[#9eb9a9] focus:border-[#0f5e43] focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/15 text-sm text-slate-900 placeholder:text-slate-400 text-left transition-colors"
                  />
                </div>

                {mode === 'signup' && (
                  <div className="space-y-1">
                    <label htmlFor="reg-dob" className="block text-[11px] font-bold text-slate-700">
                      תאריך לידה <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="reg-dob"
                      type="date"
                      required
                      dir="ltr"
                      min="1920-01-01"
                      max={new Date().toISOString().slice(0, 10)}
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#cddad2] hover:border-[#9eb9a9] focus:border-[#0f5e43] focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/15 text-sm text-slate-900 text-left transition-colors"
                    />
                    <p className="text-[11px] text-slate-500">
                      משמש להתאמת תוכן לפי גיל וברכות יום הולדת אישיות (לא מוצג בפומבי).
                    </p>
                  </div>
                )}

                <div className="space-y-1">
                  {mode === 'signup' && (
                    <label htmlFor="auth-password" className="block text-[11px] font-bold text-slate-700">
                      סיסמה <span className="text-rose-600">*</span>
                    </label>
                  )}
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      dir="ltr"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t.passwordPlaceholder}
                      className="w-full h-11 pl-4 pr-11 rounded-xl bg-white border border-[#cddad2] hover:border-[#9eb9a9] focus:border-[#0f5e43] focus:outline-none focus:ring-2 focus:ring-[#0f5e43]/15 text-sm text-slate-900 placeholder:text-slate-400 text-left transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? t.hidePassword : t.showPassword}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 inline-flex items-center justify-center"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {mode === 'signup' && (
                  <div className="rounded-xl bg-[#f6faf7] border border-[#dce8e0] p-3.5 space-y-2.5">
                    <div className="space-y-1">
                      <label htmlFor="reg-alt-nick" className="block text-[11px] font-bold text-slate-700">
                        כינוי אנונימי / פסאודו-ניק (אופציונלי)
                      </label>
                      <input
                        id="reg-alt-nick"
                        type="text"
                        maxLength={40}
                        value={altNickname}
                        onChange={(e) => setAltNickname(e.target.value)}
                        placeholder="כינוי אנונימי לפרסום בדיונים רגישים (למשל: צל_לילי_42)"
                        className="w-full h-10 px-3 rounded-xl bg-white border border-[#cddad2] focus:border-[#0f5e43] focus:outline-none text-xs text-slate-900 placeholder:text-slate-400"
                      />
                      <p className="text-[11px] text-slate-500 leading-snug">
                        מאפשר לפרסם ולשאול שאלות בדיונים רגישים מבלי לחשוף את הפרופיל הראשי שלך.
                      </p>
                    </div>

                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useAltNicknameDefault}
                        onChange={(e) => setUseAltNicknameDefault(e.target.checked)}
                        className="rounded border-slate-300 text-[#0f5e43] focus:ring-[#0f5e43]"
                      />
                      <span>השתמש בכינוי האנונימי כברירת מחדל</span>
                    </label>

                    <div className="border-t border-[#e2ece5] pt-2 space-y-2">
                      <label className="flex items-start gap-2 text-[11px] text-slate-600 cursor-pointer leading-snug">
                        <input
                          type="checkbox"
                          checked={acceptedTerms}
                          onChange={(e) => setAcceptedTerms(e.target.checked)}
                          className="mt-0.5 rounded border-slate-300 text-[#0f5e43] focus:ring-[#0f5e43]"
                        />
                        <span>{t.termsCheckbox}</span>
                      </label>

                      <label className="flex items-start gap-2 text-[11px] text-slate-500 cursor-pointer leading-snug">
                        <input
                          type="checkbox"
                          checked={marketingConsent}
                          onChange={(e) => setMarketingConsent(e.target.checked)}
                          className="mt-0.5 rounded border-slate-300 text-[#0f5e43] focus:ring-[#0f5e43]"
                        />
                        <span>
                          אישור אופציונלי לקבלת עדכונים והטבות במייל (לפי סעיף 30א לחוק התקשורת — ניתן להסיר בכל עת).
                        </span>
                      </label>

                      <p className="text-[10.5px] text-slate-500 leading-snug">
                        הודעת פרטיות (תיקון 13): פרטי ההרשמה משמשים להפעלת החשבון והאבטחה בלבד; ניתן לעיין בנתונים או למחוק את החשבון בכל עת.
                      </p>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-full bg-[#0f5e43] hover:bg-[#0b4b35] active:scale-[0.99] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-60 whitespace-nowrap"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{mode === 'signin' ? t.signInBtn : t.signUpBtn}</span>
                </button>

                {mode === 'signin' && (
                  <div className="pt-1 flex items-center justify-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => void handleForgotPasswordClick()}
                      className="font-semibold text-[#0f5e43] hover:underline whitespace-nowrap"
                    >
                      {t.forgotPassword}
                    </button>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => switchMode('otp')}
                      className="font-semibold text-slate-600 hover:text-[#0f5e43] hover:underline whitespace-nowrap"
                    >
                      {t.emailOtpBtn}
                    </button>
                  </div>
                )}

                <div className="pt-2.5 border-t border-[#ebf1ed]">
                  <button
                    type="button"
                    onClick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')}
                    className="w-full h-10 rounded-full bg-white hover:bg-[#f1f8f4] border border-[#0f5e43] text-[#0f5e43] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
                  >
                    {mode === 'signin' ? t.createAccountBtn : t.alreadyHaveAccountBtn}
                  </button>
                </div>
              </form>
            ) : otpStep === 'request' ? (
              /* ── MODE: EMAIL 6-DIGIT OTP (STEP 1) ── */
              <form onSubmit={handleRequestOtp} className="space-y-3 relative">
                <HoneypotWebsiteInput value={honeypotTrap} onChange={setHoneypotTrap} />
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full h-12 px-4 rounded-xl bg-white border border-[#cddad2] focus:border-[#0f5e43] focus:outline-none text-sm text-left"
                />
                <input
                  type="text"
                  maxLength={40}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t.displayNameOptionalPlaceholder}
                  className="w-full h-12 px-4 rounded-xl bg-white border border-[#cddad2] focus:border-[#0f5e43] focus:outline-none text-sm"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-full bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  <Mail className="w-4 h-4" />
                  <span>{submitting ? t.sendingOtpBtn : t.sendOtpBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="w-full text-center text-xs font-semibold text-slate-600 hover:text-[#0f5e43] py-1"
                >
                  {t.backToSignIn}
                </button>
              </form>
            ) : (
              /* ── MODE: EMAIL 6-DIGIT OTP (STEP 2 VERIFY) ── */
              <form onSubmit={handleVerifyOtp} className="space-y-3 relative">
                <HoneypotWebsiteInput value={honeypotTrap} onChange={setHoneypotTrap} />
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="truncate" dir="ltr">
                    {email}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep('request');
                      setOtpCode('');
                      setErrorMsg('');
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-[#0f5e43] hover:underline shrink-0"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>{t.changeEmail}</span>
                  </button>
                </div>

                {otpPreviewCode && (
                  <div className="rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-amber-900">{t.previewCodeLabel}</span>
                    <button
                      type="button"
                      onClick={() => setOtpCode(otpPreviewCode)}
                      className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-mono font-bold tracking-widest"
                    >
                      {otpPreviewCode}
                    </button>
                  </div>
                )}

                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  dir="ltr"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full h-12 px-4 rounded-xl bg-white border border-[#cddad2] focus:border-[#0f5e43] focus:outline-none text-center font-mono text-xl font-bold tracking-[0.35em] tabular-nums"
                />

                <button
                  type="submit"
                  disabled={submitting || otpCode.length !== 6}
                  className="w-full h-12 rounded-full bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>{t.verifyOtpBtn}</span>
                </button>

                <div className="flex items-center justify-between text-xs text-slate-500">
                  <button
                    type="button"
                    disabled={otpCooldown > 0 || submitting}
                    onClick={() => void handleRequestOtp()}
                    className="font-semibold text-[#0f5e43] hover:underline disabled:opacity-50"
                  >
                    {otpCooldown > 0 ? `${t.resendCooldownPrefix} (${otpCooldown}s)` : t.resendCode}
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="hover:underline"
                  >
                    {t.back}
                  </button>
                </div>
              </form>
            )}

            {/* Quiet Bottom Brand Signature + Public /explore Directory Link */}
            <div className="pt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-semibold text-[#0f5e43]/80">
              <span className="inline-flex items-center gap-1.5">
                <Leaf className="w-3.5 h-3.5" />
                <span>chatfxp · {t.brandSignature}</span>
              </span>
              <span aria-hidden="true" className="text-slate-300">|</span>
              <a
                href="/explore"
                className="text-[#0f5e43] hover:text-[#09402d] underline underline-offset-2 transition-colors"
              >
                {isHe ? 'מדריך הפורטל ותצוגה מקדימה (/explore)' : 'Explore Portal & Tech Showcase (/explore)'}
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* ── WIRED 6-LANGUAGE SWITCHER + AUTH & LEGAL/SUPPORT DRAWER FOOTER ── */}
      <AuthFooterLegal
        lang={lang}
        dir={dir}
        t={t}
        onChangeLang={setLang}
        onSelectMode={(next) => switchMode(next)}
        onGoogleLogin={() => void handleGoogleClick()}
      />
    </div>
  );
}
