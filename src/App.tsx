import { JungleBackdropLayer } from './components/JungleBackdropLayer';
import { FeedWorkspace, LiveChatPanelHost } from './features/feed/FeedWorkspace';
import { RightRail } from './features/feed/RightRail';
import { ModalRegistry } from './features/modals/ModalRegistry';
import {
  PortalBottomChrome,
  PortalNavigationRails,
  PortalTopBar,
} from './features/shell/PortalChrome';
import { PublicRouteGate } from './features/shell/PublicRouteGate';
import { usePortalWorkspace } from './features/shell/usePortalWorkspace';
import { isHoneypotPath } from './utils/honeypotGuard';

/**
 * chatfxp.com Root Application Shell (< 100 lines).
 * Composes isolated feature folders (`src/features/*`) over a single deterministic
 * workspace controller (`usePortalWorkspace`), global `LocaleContext` (IL/US),
 * and single-active-popup `UIStoreProvider`.
 */
export function App() {
  const ws = usePortalWorkspace();

  if (isHoneypotPath(ws.publicPathname) || ws.isExploreRoute || !ws.isEffectivelySignedIn) {
    return (
      <PublicRouteGate
        publicPathname={ws.publicPathname}
        publicSearch={ws.publicSearch}
        isExploreRoute={ws.isExploreRoute}
        isEffectivelySignedIn={ws.isEffectivelySignedIn}
        authReady={ws.authReady}
        loggedOutAuthMode={ws.loggedOutAuthMode}
        pendingQrApproval={ws.pendingQrApproval}
        signingIn={ws.signingIn}
        onNavigateExplore={ws.handleNavigateExplore}
        onExitExploreToLogin={ws.handleExitExploreToLogin}
        onBackToPublicHome={ws.handleBackToPublicHome}
        onOpenPublicAuth={ws.handleOpenPublicAuth}
        onNavigatePublicUrl={ws.handleNavigatePublicUrl}
        onSignInGoogle={ws.handleGoogleSignIn}
        onSignInGoogleRedirect={ws.handleGoogleSignInRedirect}
        onEmailPasswordAuth={ws.handleEmailPasswordAuth}
        onResetPassword={ws.handlePasswordReset}
        onOtpAuthenticated={ws.handleOtpAuthenticated}
      />
    );
  }

  return (
    <div
      dir={ws.locale.dir}
      className={`relative min-h-dvh w-full max-w-full overflow-x-clip ${ws.activeAmbiance.backdropClass} ${
        ws.activeAmbiance.backdropImageUrl ? 'jungle-photo-active' : ''
      } text-[var(--text-primary)] selection:bg-slate-900 selection:text-white dark:selection:bg-white dark:selection:text-slate-950 transition-colors duration-200`}
    >
      <JungleBackdropLayer
        ambiance={ws.activeAmbiance}
        isDark={ws.theme === 'dark'}
        ambientWindow={ws.smartAmbient}
        subsiteTheme={ws.activeSubsiteTheme}
      />

      <PortalTopBar ws={ws} />
      <FeedWorkspace ws={ws} />

      <RightRail
        chatDrawerOpen={ws.chatDrawerOpen}
        onCloseMobileChat={() => ws.setChatDrawerOpen(false)}
        renderChatPanel={(isMobile) => <LiveChatPanelHost ws={ws} isDrawer={isMobile} />}
      />

      <PortalNavigationRails ws={ws} />
      <PortalBottomChrome ws={ws} />
      <ModalRegistry ws={ws} />
    </div>
  );
}

export default App;
