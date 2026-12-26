import { lazy, Suspense } from 'react';
import { signOut } from 'firebase/auth';
import { doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { Play, X } from 'lucide-react';
import { AdaptiveHubComposerModal } from '../../components/AdaptiveHubComposerModal';
import { CompanionAndRetentionEngine } from '../../components/CompanionAndRetentionEngine';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { FloatingDmDock } from '../../components/FloatingDmDock';
import { IsraelPrideFlagEasterEgg } from '../../components/IsraelPrideFlagEasterEgg';
import { InteractiveScrollEnhancer, JungleCrittersBar } from '../../components/JungleCrittersBar';
import { LiveCallStage, RemoteAudioBridge } from '../../components/LiveCallStage';
import { OfflineIndicator } from '../../components/OfflineIndicator';
import { P2PCallInviteOverlay } from '../../components/P2PCallInviteOverlay';
import { QrLoginApproveModal } from '../../components/QrLoginApproveModal';
import {
  ReportAndBlockModal,
  SafetyAndModerationQueueModal,
} from '../../components/SafetyModerationModals';
import { SocialCircleInviteToast } from '../../components/SocialCircleInviteToast';
import { FloatingTtsPill } from '../../components/SpeechControls';
import { getPortalHubById } from '../../config/portalHubs';
import { useLocale } from '../../core/locale/LocaleContext';
import { useUIStore } from '../../core/store/useUIStore';
import { savePersonalSpace } from '../../data/ageAndPersonalSpace';
import { saveLocalAvatarOverride } from '../../data/illustratedAvatars';
import { auth, db } from '../../firebase';
import {
  markOnboardingCompletedLocal,
  upsertUserProfileRecord,
} from '../../services/userProfileService';
import { VALIDATION_LIMITS } from '../../types/portal';
import { requestAmbientPresetPlayback } from '../../utils/ambientSoundSynth';
import { clearCrossSubdomainSsoSession } from '../../utils/crossSubdomainSso';
import { findSimulatedProfile } from '../../utils/simSocialEngine';
import type { PortalWorkspace } from '../shell/usePortalWorkspace';

const LoginV3Modal = lazy(() =>
  import('../../components/LoginV3Modal').then((m) => ({ default: m.LoginV3Modal })),
);
const ProfilePeekDrawer = lazy(() =>
  import('../../components/ProfilePeekDrawer').then((m) => ({ default: m.ProfilePeekDrawer })),
);
const LiveElaborationModal = lazy(() =>
  import('../../components/LiveElaborationModal').then((m) => ({
    default: m.LiveElaborationModal,
  })),
);
const ArticleReaderModal = lazy(() =>
  import('../../components/ArticleReaderModal').then((m) => ({ default: m.ArticleReaderModal })),
);
const ProfileStudioModal = lazy(() =>
  import('../../components/ProfileStudioModal').then((m) => ({ default: m.ProfileStudioModal })),
);
const MyPostsDrawer = lazy(() =>
  import('../../components/MyPostsDrawer').then((m) => ({ default: m.MyPostsDrawer })),
);
const MyPersonalSpaceModal = lazy(() =>
  import('../../components/MyPersonalSpaceModal').then((m) => ({
    default: m.MyPersonalSpaceModal,
  })),
);
const ContextMediaQuickModal = lazy(() =>
  import('../../components/ContextMediaManagerPanel').then((m) => ({
    default: m.ContextMediaQuickModal,
  })),
);
const GovernanceConsoleModal = lazy(() =>
  import('../../components/GovernanceConsoleModal').then((m) => ({
    default: m.GovernanceConsoleModal,
  })),
);
const ApplyModeratorModal = lazy(() =>
  import('../../components/ApplyModeratorModal').then((m) => ({ default: m.ApplyModeratorModal })),
);
const FirstLoginOnboardingModal = lazy(() =>
  import('../../components/FirstLoginOnboardingModal').then((m) => ({
    default: m.FirstLoginOnboardingModal,
  })),
);

/**
 * Centralized Modal, Overlay, Call Stage, Critter Companion, and Toast Registry.
 * Keeps src/App.tsx lean while preserving every lazy modal and live WebRTC overlay.
 */
export function ModalRegistry({ ws }: { ws: PortalWorkspace }) {
  const { dir } = useLocale();
  const { activePopup, closePopup, setDesktopChatDocked } = useUIStore();

  return (
    <>
      {ws.loginV3ModalOpen && (
        <Suspense fallback={null}>
          <LoginV3Modal
            open={ws.loginV3ModalOpen}
            signingInGoogle={ws.signingIn}
            onClose={() => ws.setLoginV3ModalOpen(false)}
            onSignInGoogle={async () => {
              await ws.handleGoogleSignIn();
            }}
            onEmailPasswordAuth={ws.handleEmailPasswordAuth}
            onOtpAuthenticated={ws.handleOtpAuthenticated}
          />
        </Suspense>
      )}

      <QrLoginApproveModal
        open={ws.qrApproveModalOpen}
        initialPair={ws.pendingQrApproval}
        userDisplayName={
          ws.effectiveProfile?.displayName || ws.authUser?.displayName || 'חבר chatfxp'
        }
        userEmail={ws.effectiveEmail || ''}
        userAvatarUrl={ws.effectiveProfile?.avatarUrl || ws.authUser?.photoURL || ''}
        getAuthToken={async () =>
          ws.authUser ? await ws.authUser.getIdToken() : ws.otpSession?.token || null
        }
        onClose={ws.handleCloseQrApproveModal}
        onApproved={() => ws.notify('הכניסה למחשב אושרה בהצלחה!')}
      />

      <AdaptiveHubComposerModal
        open={ws.composerOpen}
        hub={ws.showHomeHubOverview ? getPortalHubById('forum') : ws.activeHub}
        currentUid={ws.effectiveUid}
        currentProfile={ws.effectiveProfile}
        detectedCity={ws.detectedCity}
        personaAlias={ws.personaAlias}
        onChangePersonaAlias={ws.setPersonaAlias}
        canUseEditorialPersonas={ws.canUseEditorialPersonas}
        systemPersonas={ws.systemPersonas}
        initialPrefill={ws.composerPrefill}
        onClose={() => {
          ws.setComposerOpen(false);
          ws.setComposerPrefill(null);
        }}
        onRequireLogin={() => void ws.handleGoogleSignIn()}
        onSubmit={ws.handleAdaptiveComposerSubmit}
      />

      <InteractiveScrollEnhancer />

      <JungleCrittersBar
        visible={ws.crittersVisible}
        petId={ws.petId}
        feedSignal={ws.feedAnimalSignal}
        audioPlaying={ws.mediaPlayback.isPlaying || ws.ambientNature.anyActive}
        subsiteMood={
          !ws.showHomeHubOverview && ws.activeTab === 'home' && ws.activeSubsite === 'stage'
            ? 'cozy'
            : !ws.showHomeHubOverview &&
                ws.activeTab === 'home' &&
                ws.activeSubsite === 'nightlife'
              ? 'nightlife'
              : 'default'
        }
        unreadCount={ws.unreadCount}
        onOpenInbox={() => {
          ws.setActiveTab('inbox');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onCatchReward={(petNameHe, treatLabelHe, xpAmount, combo) => {
          ws.setPetCombo(combo);
          ws.awardCompanionXp(
            xpAmount,
            combo > 1
              ? `${petNameHe} תפס את ה${treatLabelHe}! קומבו x${combo} (+${xpAmount} XP)`
              : `${petNameHe} תפס את ה${treatLabelHe}! (+${xpAmount} XP)`,
          );
        }}
        ambientContext={{
          dayPhase: ws.smartAmbient.dayPhase,
          weatherCue: ws.smartAmbient.weatherCue,
          isStormy: ws.smartAmbient.isStormy,
          ambientEnabled: ws.smartAmbient.enabled,
          reducedMotion: ws.smartAmbient.reducedMotion,
        }}
      />

      {ws.peekProfile && (
        <Suspense fallback={null}>
          <ProfilePeekDrawer
            profile={ws.peekProfile}
            onClose={() => ws.setPeekProfile(null)}
            onStartDirectChat={(uid, name, prompt) =>
              void ws.handleStartDirectChat(uid, name, prompt)
            }
            onStartDirectCall={(uid, name, mode) => void ws.handleStartDirectCall(uid, name, mode)}
            onSendFlowerXp={(name) => ws.awardCompanionXp(5, `שלחת פרח ל-${name}! 🌸 (+5 XP)`)}
          />
        </Suspense>
      )}

      <IsraelPrideFlagEasterEgg triggerKey={ws.prideEggKey} onClose={() => ws.setPrideEggKey(0)} />

      <CompanionAndRetentionEngine
        state={ws.companionState}
        onUpdateState={ws.updateCompanionState}
        companionNudgeHe={ws.brokerTrends?.companionNudgeHe}
        toastMessage={ws.companionToast}
        onDismissToast={() => ws.setCompanionToast(null)}
        onJumpToGames={() => {
          ws.setActiveTab('games');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onJumpToLiveBroker={() => ws.openElaboration('broker')}
      />

      {ws.elaborationModal.open && activePopup === 'dataBar' && (
        <Suspense fallback={null}>
          <LiveElaborationModal
            open={ws.elaborationModal.open && activePopup === 'dataBar'}
            initialTab={ws.elaborationModal.tab}
            cityHe={ws.detectedCity}
            displayLabel={ws.userLocation.displayLabel || ws.detectedCity}
            countryCode={ws.userLocation.countryCode}
            timeZone={ws.userLocation.timeZone}
            holidays={ws.userLocation.holidays}
            coords={ws.gpsCoords}
            destLabelHe={ws.pulseCompanionZone.shortHe}
            destCoords={{ lat: ws.pulseCompanionZone.lat, lng: ws.pulseCompanionZone.lng }}
            onClose={() => {
              ws.setElaborationModal((prev) => ({ ...prev, open: false }));
              closePopup('dataBar');
            }}
            onStartTopicFromHeadline={ws.handleStartTopicFromHeadline}
            onJumpToFullHub={(tab) => {
              ws.setElaborationModal((prev) => ({ ...prev, open: false }));
              closePopup('dataBar');
              if (tab === 'radar') ws.handleSelectHub('sector51');
              else if (tab === 'broker') ws.handleSelectHub('news');
            }}
          />
        </Suspense>
      )}

      <FloatingTtsPill offsetBottomClass="bottom-[88px] md:bottom-[74px]" />

      {ws.ambientPromptVisible &&
        ws.activeSubsiteTheme?.ambientSuggestion &&
        !ws.mediaPlayback.isPlaying && (
          <div
            role="status"
            dir={dir}
            className="fixed bottom-[76px] md:bottom-[72px] left-1/2 -translate-x-1/2 z-[36] max-w-[calc(100vw-24px)] sm:max-w-lg px-3.5 py-2 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] shadow-[0_12px_32px_rgba(32,16,4,0.28)] flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-2 duration-300 text-[var(--text-primary)]"
          >
            <span className="text-xs font-semibold truncate">
              {ws.activeSubsiteTheme.ambientSuggestion.promptHe}
            </span>
            <button
              type="button"
              onClick={() => {
                const defaultPreset = ws.activeSubsiteTheme!.ambientSuggestion!.defaultPresetId;
                requestAmbientPresetPlayback(defaultPreset);
                ws.dismissAmbientPrompt(true);
              }}
              className="h-7 px-3 rounded-xl theme-accent-btn text-xs font-extrabold inline-flex items-center gap-1 shrink-0 shadow-xs transition-all cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>נגן</span>
            </button>
            <button
              type="button"
              onClick={() => ws.dismissAmbientPrompt(true)}
              aria-label="סגור הצעת אווירה"
              className="w-6 h-6 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] inline-flex items-center justify-center shrink-0 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

      <ErrorBoundary compact fallbackTitle="שגיאה בחלון הצ׳אט הצף">
        <FloatingDmDock
          onOpenProfile={(uid) => {
            const found = findSimulatedProfile(uid);
            if (found) ws.setPeekProfile(found);
          }}
          chromeHidden={false}
        />
      </ErrorBoundary>

      <SocialCircleInviteToast
        pendingInvite={ws.socialCircle.pendingInvite}
        latestMessage={ws.isViewingNonCirclePersonalDm ? null : ws.socialCircle.latestBubbleToast}
        stage={ws.socialCircle.state.stage}
        onAccept={ws.socialCircle.acceptFriendRequest}
        onDefer={ws.socialCircle.deferFriendRequest}
        onDismissMessage={ws.socialCircle.dismissBubbleToast}
        onOpenChat={() => setDesktopChatDocked(true)}
      />

      <Suspense fallback={null}>
        <ArticleReaderModal onStartTopicFromHeadline={ws.handleStartTopicFromHeadline} />
      </Suspense>

      {ws.profileModalOpen && (
        <Suspense fallback={null}>
          <ProfileStudioModal
            open={ws.profileModalOpen}
            initialTab={ws.profileModalTab}
            currentUid={ws.authUser?.uid || null}
            currentRole={ws.effectiveRole}
            canOpenGovernance={ws.canOpenGovernance}
            privacyConsent={ws.privacyConsent}
            onUpdateConsent={ws.handleUpdateConsent}
            onOpenGovernance={() => {
              ws.setProfileModalOpen(false);
              ws.setGovernanceOpen(true);
            }}
            onAccountDeleted={() => {
              ws.setProfileModalOpen(false);
              void clearCrossSubdomainSsoSession();
              void signOut(auth);
              ws.notify('החשבון והנתונים האישיים נמחקו');
            }}
            profile={ws.currentUserProfile}
            userEmail={ws.authUser?.email || null}
            googlePhotoUrl={ws.authUser?.photoURL || null}
            detectedCity={ws.detectedCity}
            onRequestGps={ws.handleRequestGps}
            onSaveProfile={ws.handleSaveProfile}
            onShareYoutubeToForum={ws.handleShareYoutubeToForum}
            onShareYoutubeToChat={ws.handleShareYoutubeToChat}
            onDomainsChanged={(map) => ws.setCustomDomains(map)}
            onSignOut={ws.handleSignOut}
            onClose={() => ws.setProfileModalOpen(false)}
            streakDays={ws.streakDays}
            karmaPoints={ws.karmaPoints}
          />
        </Suspense>
      )}

      {ws.myPostsOpen && (
        <Suspense fallback={null}>
          <MyPostsDrawer
            open={ws.myPostsOpen}
            currentUid={ws.authUser?.uid || null}
            posts={ws.allPosts}
            postStatsById={ws.postStatsById}
            onClose={() => ws.setMyPostsOpen(false)}
            onRequestAuth={() => void ws.handleGoogleSignIn()}
            onOpenNewPost={() => {
              ws.setMyPostsOpen(false);
              ws.setComposerOpen(true);
            }}
            onJumpToPost={(post) => {
              ws.setMyPostsOpen(false);
              ws.handleSelectHub(post.subsite);
              ws.setHighlightedArticleId(post.id);
            }}
            onUpdatePost={ws.handleUpdatePost}
            onDeletePost={ws.handleDeletePost}
          />
        </Suspense>
      )}

      {ws.personalSpaceOpen && (
        <Suspense fallback={null}>
          <MyPersonalSpaceModal
            open={ws.personalSpaceOpen}
            initialTab={ws.personalSpaceTab}
            profile={ws.currentUserProfile}
            googlePhotoUrl={ws.authUser?.photoURL || null}
            detectedCity={ws.detectedCity}
            personalSpace={ws.personalSpace}
            streakDays={ws.streakDays}
            karmaPoints={ws.karmaPoints}
            onClose={() => ws.setPersonalSpaceOpen(false)}
            onSavePersonalSpace={(nextSpace, profilePatch) => {
              ws.setPersonalSpace(nextSpace);
              savePersonalSpace(ws.authUser?.uid || null, nextSpace);
              if (profilePatch?.avatarUrl) {
                saveLocalAvatarOverride(ws.effectiveUid, profilePatch.avatarUrl);
                ws.setLocalAvatarOverride(profilePatch.avatarUrl);
              }
              if (profilePatch) {
                ws.setCurrentUserProfile((prev) =>
                  prev
                    ? {
                        ...prev,
                        ...(profilePatch.avatarUrl ? { avatarUrl: profilePatch.avatarUrl } : {}),
                        ...(profilePatch.city ? { city: profilePatch.city } : {}),
                        ...(profilePatch.gender ? { gender: profilePatch.gender } : {}),
                      }
                    : prev,
                );
              }
              if (ws.authUser && profilePatch) {
                const hasPublicPatch = Boolean(profilePatch.avatarUrl || profilePatch.city);
                const hasPrivatePatch = Boolean(profilePatch.gender);
                if (hasPublicPatch || hasPrivatePatch) {
                  const spaceBatch = writeBatch(db);
                  if (hasPublicPatch) {
                    spaceBatch.update(doc(db, 'publicProfiles', ws.authUser.uid), {
                      ...(profilePatch.avatarUrl ? { avatarUrl: profilePatch.avatarUrl } : {}),
                      ...(profilePatch.city ? { city: profilePatch.city } : {}),
                      updatedAt: serverTimestamp(),
                    });
                  }
                  if (hasPrivatePatch) {
                    spaceBatch.update(doc(db, 'users', ws.authUser.uid), {
                      gender: profilePatch.gender,
                      updatedAt: serverTimestamp(),
                    });
                  }
                  void spaceBatch.commit().catch(() => {});
                }
              }
              ws.notify('המרחב האישי נשמר');
              ws.socialCircle.recordInteraction('aura', 'המרחב האישי והאווטאר');
            }}
            onPlayMusicUrl={(url, title) => ws.handlePlayMediaUrl(url, title)}
            onOpenFullProfileSettings={() => {
              ws.setPersonalSpaceOpen(false);
              ws.setProfileModalTab('profile');
              ws.setProfileModalOpen(true);
            }}
            onRequestAuth={() => void ws.handleGoogleSignIn()}
          />
        </Suspense>
      )}

      {ws.authUser && ws.canManageContextMedia && ws.contextMediaModalOpen && (
        <Suspense fallback={null}>
          <ContextMediaQuickModal
            open={ws.contextMediaModalOpen}
            onClose={() => ws.setContextMediaModalOpen(false)}
            currentUid={ws.authUser.uid}
            isGlobalAdmin={ws.isActualGlobalAdmin}
            assignedSubsites={ws.actualAssignedSubsites}
            dbSettings={ws.contextMediaSettings}
            publicRooms={ws.allRooms}
            initialSubsite={ws.activeSubsite}
            initialRoomId={ws.activeRoomId}
            onSaved={(msg) => ws.notify(msg)}
          />
        </Suspense>
      )}

      {ws.authUser && ws.canOpenGovernance && ws.governanceOpen && (
        <Suspense fallback={null}>
          <GovernanceConsoleModal
            open={ws.governanceOpen}
            onClose={() => ws.setGovernanceOpen(false)}
            currentUid={ws.authUser.uid}
            currentEmail={ws.authUser.email || ''}
            currentDisplayName={
              ws.currentUserProfile?.displayName || ws.authUser.displayName || 'מנהל'
            }
            currentRole={ws.actualRole}
            isFounder={ws.isActualFounder}
            rolePreview={ws.rolePreview}
            onChangeRolePreview={ws.setRolePreview}
            members={ws.communityMembers}
            roleAssignments={ws.roleAssignments}
            applications={ws.applications}
            systemPersonas={ws.systemPersonas}
            auditLogs={ws.auditLogs}
            triageItems={ws.triageItems}
            affiliateLinks={ws.affiliateLinks}
            editorialArticles={ws.editorialArticles}
            abExperiments={ws.abExperiments}
            globalConfig={ws.globalConfig}
            contextMediaSettings={ws.contextMediaSettings}
            publicRooms={ws.allRooms}
            assignedSubsites={ws.actualAssignedSubsites}
            initialTab={ws.governanceInitialTab}
            simulationState={ws.simState}
            onChangeSimulationState={ws.handleChangeSimState}
            scheduledSimActions={ws.scheduledSimActions}
            executedSimActions={ws.executedSimActions}
            onExecuteNextSimAction={ws.handleExecuteNextSimAction}
            onRunFullSimMatrix={ws.handleRunFullSimMatrix}
            simMatrixResult={ws.simMatrixResult}
            simHealthChecks={ws.simHealthChecks}
            onStartDirectChatWithMember={(member) => {
              ws.setGovernanceOpen(false);
              void ws.handleStartDirectChat(member.uid, member.displayName);
            }}
          />
        </Suspense>
      )}

      {ws.applyModSubsite && ws.authUser && (
        <Suspense fallback={null}>
          <ApplyModeratorModal
            open={Boolean(ws.applyModSubsite)}
            onClose={() => ws.setApplyModSubsite(null)}
            subsite={ws.applyModSubsite}
            profile={ws.currentUserProfile}
            currentUid={ws.authUser.uid}
            alreadyApplied={ws.appliedSubsites.has(ws.applyModSubsite)}
            onSubmitted={() => {
              ws.setAppliedSubsites((prev) => new Set(prev).add(ws.applyModSubsite!));
              ws.notify('בקשתך לניהול הקהילה נשלחה לבדיקה');
            }}
          />
        </Suspense>
      )}

      <RemoteAudioBridge remoteMediaMap={ws.callState.remoteMediaMap} />

      {ws.callState.activeCallRoom &&
        ws.callState.expanded &&
        ws.authUser &&
        ws.currentUserProfile && (
          <LiveCallStage
            activeCallRoom={ws.callState.activeCallRoom}
            currentUid={ws.authUser.uid}
            currentUserName={ws.currentUserProfile.displayName}
            currentUserAvatar={ws.currentUserProfile.avatarUrl}
            localStream={ws.callState.localStream}
            callPeers={ws.callState.callRoomPeers}
            remoteMediaMap={ws.callState.remoteMediaMap}
            micEnabled={ws.callState.micEnabled}
            camEnabled={ws.callState.camEnabled}
            screenSharing={ws.callState.screenSharing}
            micLevel={ws.callState.micLevel}
            callDurationSec={ws.callState.callDurationSec}
            audioDevices={ws.callState.audioDevices}
            videoDevices={ws.callState.videoDevices}
            selectedAudioId={ws.callState.selectedAudioId}
            selectedVideoId={ws.callState.selectedVideoId}
            expanded={ws.callState.expanded}
            onToggleExpanded={() => ws.callState.setExpanded(false)}
            onToggleMic={ws.callState.toggleMic}
            onToggleCamera={ws.callState.toggleCamera}
            onToggleScreenShare={ws.callState.toggleScreenShare}
            onSwitchDevice={ws.callState.switchDevice}
            onLeaveCall={ws.callState.leaveCall}
            variant="modal"
          />
        )}

      <P2PCallInviteOverlay
        incomingInvites={ws.callState.incomingInvites}
        outgoingInvite={ws.callState.outgoingInvite}
        joining={ws.callState.joining}
        onApprove={(invite) => {
          const room = ws.allRooms.find((r) => r.id === invite.roomId) || {
            id: invite.roomId,
            type: 'direct' as const,
            name: invite.callerName,
            topic: 'direct',
            isPublic: false,
            participantIds: invite.participantIds,
            lastMessageText: '',
            createdBy: invite.callerUid,
          };
          void ws.callState.approveIncomingInvite(invite, room);
        }}
        onReject={ws.callState.rejectIncomingInvite}
        onCancelOutgoing={ws.callState.cancelOutgoingInvite}
      />

      <ReportAndBlockModal
        target={ws.reportTarget}
        onClose={() => ws.setReportTarget(null)}
        onSubmitReport={ws.communitySafety.submitReport}
        onBlockOnly={ws.communitySafety.blockAuthor}
      />

      <SafetyAndModerationQueueModal
        open={ws.safetyQueueOpen}
        onClose={() => ws.setSafetyQueueOpen(false)}
        isAdmin={ws.isActualGlobalAdmin}
        reports={ws.communitySafety.adminReports}
        loadingReports={ws.communitySafety.loadingAdminReports}
        blockedUsers={ws.communitySafety.blockedUsers}
        onRefreshReports={() => void ws.communitySafety.loadAdminReports()}
        onResolveReport={ws.communitySafety.resolveAdminReport}
        onUnblockUser={ws.communitySafety.unblockAuthor}
      />

      {ws.toastMsg && (
        <div
          role="status"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-950/95 dark:bg-slate-100/95 text-white dark:text-slate-950 text-xs font-medium shadow-lg whitespace-nowrap"
        >
          {ws.toastMsg}
        </div>
      )}

      {ws.isEffectivelySignedIn && ws.effectiveUid && ws.onboardingOpen && (
        <Suspense fallback={null}>
          <FirstLoginOnboardingModal
            open={ws.onboardingOpen}
            initialStep={ws.onboardingStep}
            currentUid={ws.effectiveUid}
            userEmail={ws.effectiveEmail}
            googleDisplayName={ws.authUser?.displayName}
            googlePhotoUrl={ws.authUser?.photoURL}
            userProfileRecord={ws.userProfileRecord}
            profile={ws.effectiveProfile}
            realFriendsCount={ws.liveFriendshipsCount}
            acceptedInviteName={ws.acceptedInviteName}
            onSaveProfile={async ({
              displayName,
              fullName,
              email,
              dob,
              username,
              altNickname,
              useAltNicknameDefault,
              city,
              topics,
              preferredTopics,
              avatarUrl,
              onboardingCompleted,
            }) => {
              try {
                const resolvedCompleted =
                  onboardingCompleted ?? ws.userProfileRecord?.onboarding_completed ?? false;
                if (resolvedCompleted) {
                  ws.onboardingResolvedUidsRef.current.add(ws.effectiveUid!);
                  markOnboardingCompletedLocal(ws.effectiveUid!);
                }
                const resolvedAvatar =
                  avatarUrl ||
                  ws.userProfileRecord?.avatar_url ||
                  ws.authUser?.photoURL ||
                  '';
                const bearerToken =
                  ws.otpSession?.token ||
                  (await ws.authUser?.getIdToken?.().catch(() => null)) ||
                  null;
                const updatedRec = await upsertUserProfileRecord(
                  {
                    id: ws.effectiveUid!,
                    full_name: fullName || displayName,
                    email: email || ws.effectiveEmail || '',
                    dob,
                    username: username || displayName,
                    alt_nickname: altNickname,
                    use_alt_nickname_default: useAltNicknameDefault,
                    avatar_url: resolvedAvatar,
                    preferred_topics: preferredTopics,
                    onboarding_completed: resolvedCompleted,
                  },
                  bearerToken,
                );
                ws.setUserProfileRecord(updatedRec);
                if (altNickname.trim()) {
                  ws.setPersonaAlias({
                    enabled: useAltNicknameDefault,
                    aliasName: altNickname.trim().slice(0, 32),
                  });
                }
                if (resolvedAvatar) {
                  saveLocalAvatarOverride(ws.effectiveUid, resolvedAvatar);
                  ws.setLocalAvatarOverride(resolvedAvatar);
                }
                ws.setCurrentUserProfile((prev) =>
                  prev
                    ? {
                        ...prev,
                        displayName,
                        fullName: fullName || prev.fullName,
                        username: username || displayName,
                        dob: dob || prev.dob,
                        city,
                        topics,
                        avatarUrl: resolvedAvatar || prev.avatarUrl,
                      }
                    : prev,
                );
                if (ws.authUser) {
                  const payload: Record<string, unknown> = {
                    displayName,
                    city,
                    topics,
                    updatedAt: serverTimestamp(),
                  };
                  if (resolvedAvatar && resolvedAvatar.length <= VALIDATION_LIMITS.avatarUrlMax) {
                    payload.avatarUrl = resolvedAvatar;
                  }
                  await updateDoc(doc(db, 'publicProfiles', ws.authUser.uid), payload).catch(
                    () => {},
                  );
                }
                ws.setDetectedCity(city);
                ws.setManualUserLocation(city);
                return true;
              } catch (err) {
                console.error('Onboarding profile update failed:', err);
                ws.notify('לא ניתן היה לשמור את הפרופיל כרגע.');
                return false;
              }
            }}
            onComplete={(preferredTopics) => {
              ws.onboardingResolvedUidsRef.current.add(ws.effectiveUid!);
              markOnboardingCompletedLocal(ws.effectiveUid!);
              ws.setOnboardingOpen(false);
              ws.notify('ברוך הבא ל-chatfxp! הפיד שלך מותאם אישית 🎉');
              void (async () => {
                try {
                  const bearerToken =
                    ws.otpSession?.token ||
                    (await ws.authUser?.getIdToken?.().catch(() => null)) ||
                    null;
                  const updatedRec = await upsertUserProfileRecord(
                    {
                      id: ws.effectiveUid!,
                      preferred_topics: preferredTopics,
                      onboarding_completed: true,
                    },
                    bearerToken,
                  );
                  ws.setUserProfileRecord(updatedRec);
                } catch {
                  // Already closed cleanly & stored locally
                }
              })();
            }}
            onClose={() => {
              ws.onboardingResolvedUidsRef.current.add(ws.effectiveUid!);
              markOnboardingCompletedLocal(ws.effectiveUid!);
              ws.setOnboardingOpen(false);
              void (async () => {
                try {
                  const bearerToken =
                    ws.otpSession?.token ||
                    (await ws.authUser?.getIdToken?.().catch(() => null)) ||
                    null;
                  const updatedRec = await upsertUserProfileRecord(
                    {
                      id: ws.effectiveUid!,
                      onboarding_completed: true,
                    },
                    bearerToken,
                  );
                  ws.setUserProfileRecord(updatedRec);
                } catch {
                  // Already dismissed locally
                }
              })();
            }}
          />
        </Suspense>
      )}

      <OfflineIndicator />
    </>
  );
}
