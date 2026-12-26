import { ChatFxpMark } from '../../components/PortalLogo';
import { HoneypotSandboxPage } from '../../components/HoneypotSandboxPage';
import {
  JungleLoginGatePage,
  type GoogleAuthAttemptResult,
} from '../../components/JungleLoginGatePage';
import type { LoginV3OtpSession } from '../../components/LoginV3Modal';
import { PublicHomePage } from '../../components/PublicHomePage';
import type { PendingQrApproval } from '../../components/QrLoginApproveModal';
import { useLocale } from '../../core/locale/LocaleContext';
import type { ExploreRoutePath } from '../../data/exploreData';
import { isSafePublicGrowthPath } from '../../data/publicGrowthCatalog';
import { PUBLIC_SECTION_IDS } from '../../data/publicHomeData';
import { ExploreRouter } from '../../pages/explore/ExploreRouter';
import type { PortalUserProfileDraft } from '../../services/userProfileService';
import { isHoneypotPath } from '../../utils/honeypotGuard';

export interface PublicRouteGateProps {
  publicPathname: string;
  publicSearch: string;
  isExploreRoute: boolean;
  isEffectivelySignedIn: boolean;
  authReady: boolean;
  loggedOutAuthMode: 'signin' | 'signup' | null;
  pendingQrApproval: PendingQrApproval | null;
  signingIn: boolean;
  onNavigateExplore: (path: ExploreRoutePath) => void;
  onExitExploreToLogin: () => void;
  onBackToPublicHome: () => void;
  onOpenPublicAuth: (mode: 'signin' | 'signup') => void;
  onNavigatePublicUrl: (pathWithQuery: string) => void;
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

/**
 * Renders public/unauthenticated routes (Honeypot, Explore, Login Gate, SSR-matched PublicHomePage).
 * Returns null once the user is signed in so the main portal shell mounts cleanly.
 */
export function PublicRouteGate({
  publicPathname,
  publicSearch,
  isExploreRoute,
  isEffectivelySignedIn,
  authReady,
  loggedOutAuthMode,
  pendingQrApproval,
  signingIn,
  onNavigateExplore,
  onExitExploreToLogin,
  onBackToPublicHome,
  onOpenPublicAuth,
  onNavigatePublicUrl,
  onSignInGoogle,
  onSignInGoogleRedirect,
  onEmailPasswordAuth,
  onResetPassword,
  onOtpAuthenticated,
}: PublicRouteGateProps) {
  const { dir, region } = useLocale();
  const isEn = region.language === 'en';

  if (isHoneypotPath(publicPathname)) {
    return <HoneypotSandboxPage pathname={publicPathname} />;
  }

  if (isExploreRoute) {
    return (
      <ExploreRouter
        pathname={publicPathname}
        onNavigateExplore={onNavigateExplore}
        onOpenLogin={onExitExploreToLogin}
      />
    );
  }

  if (isEffectivelySignedIn) return null;

  if (loggedOutAuthMode || pendingQrApproval) {
    return (
      <JungleLoginGatePage
        signingInGoogle={signingIn}
        initialMode={loggedOutAuthMode || 'signin'}
        onBackToPublicHome={onBackToPublicHome}
        incomingQrPair={pendingQrApproval}
        onSignInGoogle={onSignInGoogle}
        onSignInGoogleRedirect={onSignInGoogleRedirect}
        onEmailPasswordAuth={onEmailPasswordAuth}
        onResetPassword={onResetPassword}
        onOtpAuthenticated={onOtpAuthenticated}
      />
    );
  }

  const isCleanPublicRoute = isSafePublicGrowthPath(publicPathname);
  if (!authReady && !isCleanPublicRoute) {
    return (
      <div
        dir={dir}
        className="min-h-dvh bg-[#062117] text-white flex flex-col items-center justify-center gap-3 p-6"
      >
        <ChatFxpMark className="w-14 h-14 animate-pulse" />
        <p className="font-display text-sm font-semibold text-emerald-100/90">
          {isEn ? 'Loading your chatfxp workspace...' : 'טוען את החשבון שלך ב-chatfxp...'}
        </p>
      </div>
    );
  }

  const publicSearchParams = new URLSearchParams(publicSearch);
  const rawPublicSubsite = (publicSearchParams.get('subsite') || '').trim().toLowerCase();
  const publicSelectedSectionId = PUBLIC_SECTION_IDS.has(rawPublicSubsite) ? rawPublicSubsite : null;
  const publicSelectedPostId = (publicSearchParams.get('article') || '').trim() || null;

  return (
    <PublicHomePage
      activePath={publicPathname}
      selectedSectionId={publicSelectedSectionId}
      selectedPostId={publicSelectedPostId}
      isSignedIn={false}
      onOpenAuth={onOpenPublicAuth}
      onNavigatePublicUrl={onNavigatePublicUrl}
    />
  );
}
