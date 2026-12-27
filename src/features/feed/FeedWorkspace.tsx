import { lazy, Suspense } from 'react';
import { doc, writeBatch } from 'firebase/firestore';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { PortalHomeHub } from '../../components/PortalHomeHub';
import { YouAccountView } from '../../components/YouAccountView';
import { getGlobalTravelZone } from '../../config/interestsAndTravel';
import { savePersonalSpace, type PersonalSpaceData } from '../../data/ageAndPersonalSpace';
import { loadUserBelonging } from '../../data/siteManifest';
import { db } from '../../firebase';
import { sendCoreOsEvent } from '../../lib/coreOsClient';
import { TRADITION_LEVEL_META } from '../../services/traditionModeService';
import { deleteUserProfileAccount, upsertUserProfileRecord } from '../../services/userProfileService';
import { VALIDATION_LIMITS } from '../../types/portal';
import { bumpDailyMission } from '../../utils/communityMissionsAndLeaderboard';
import { emitPetHappyHop } from '../../utils/petCompanion';
import { isSimulatedDmRoomId } from '../../utils/simSocialEngine';
import type { PortalWorkspace } from '../shell/usePortalWorkspace';
import { SubsiteRouter } from '../subsites/SubsiteRouter';

const RealTimeChatPanel = lazy(() =>
  import('../../components/RealTimeChatPanel').then((m) => ({ default: m.RealTimeChatPanel })),
);
const TopicEntityHub = lazy(() =>
  import('../../components/TopicAndCreatorHubs').then((m) => ({ default: m.TopicEntityHub })),
);
const CreatorProfileHub = lazy(() =>
  import('../../components/TopicAndCreatorHubs').then((m) => ({ default: m.CreatorProfileHub })),
);
const SpiritualityAndToolsHub = lazy(() =>
  import('../../components/SpiritualityAndToolsHub').then((m) => ({
    default: m.SpiritualityAndToolsHub,
  })),
);
const ReelsAndVideoHub = lazy(() =>
  import('../../components/ReelsAndVideoHub').then((m) => ({ default: m.ReelsAndVideoHub })),
);
const GamesHubSubsite = lazy(() =>
  import('../../components/GamesHubSubsite').then((m) => ({ default: m.GamesHubSubsite })),
);
const CrossHubInboxView = lazy(() =>
  import('../../components/CrossHubInboxView').then((m) => ({ default: m.CrossHubInboxView })),
);

/**
 * Shared Live Chat Panel host rendered inside RightRail (both desktop docked rail and mobile drawer).
 */
export function LiveChatPanelHost({
  ws,
  isDrawer,
}: {
  ws: PortalWorkspace;
  isDrawer: boolean;
}) {
  return (
    <Suspense
      fallback={
        <div className="h-full w-full flex items-center justify-center text-xs font-semibold text-[var(--text-secondary)]">
          טוען צ׳אט חי...
        </div>
      }
    >
      <RealTimeChatPanel
        currentUserProfile={ws.currentUserProfile}
        currentUid={ws.authUser?.uid || null}
        authReady={ws.authReady}
        rooms={ws.allRooms}
        communityMembers={ws.communityMembers}
        activeRoomId={ws.activeRoomId}
        activeSubsite={ws.activeSubsite}
        suggestedRoomId={ws.activeHub.defaultRoomId}
        callState={ws.callState}
        renderInlineCall={!ws.callState.expanded}
        onSelectRoom={(id) => ws.setActiveRoomId(id)}
        onCreateTopicRoom={ws.handleCreateTopicRoom}
        onStartDirectChat={ws.handleStartDirectChat}
        onStartDirectCall={ws.handleStartDirectCall}
        onRequireLogin={ws.handleGoogleSignIn}
        onCloseMobile={
          isDrawer ? () => ws.setChatDrawerOpen(false) : () => ws.setDesktopChatDocked(false)
        }
        onOpenMusicPlayer={() => ws.setDockOpenSignal((n) => n + 1)}
        isDrawer={isDrawer}
        onApplyChatModerator={() => {
          if (!ws.authUser) {
            void ws.handleGoogleSignIn();
            return;
          }
          ws.setApplyModSubsite('chat');
        }}
        hasAppliedForChat={ws.appliedSubsites.has('chat')}
        nativeSlotCard={ws.chatNativeCard}
        canTrackNativeMetrics={ws.privacyConsent.analyticsPersonalization}
        simMessagesMap={ws.simDmMessagesMap}
        simTypingByRoom={ws.simTypingByRoom}
        onSendSimMessage={ws.handleSendSimMessage}
        onDeleteSimMessage={ws.handleDeleteSimMessage}
        onIncomingChatMessage={ws.handleIncomingLiveChatMessage}
        onMentionProfile={(profile, msgText) => {
          void ws.handleStartDirectChat(profile.uid, profile.displayName, msgText);
        }}
        onOpenProfilePeek={ws.setPeekProfile}
        circleMessages={ws.socialCircle.state.messages}
        circleMessagesByRoom={ws.socialCircle.state.messagesByRoom}
        circleTyping={ws.socialCircle.typingIndicator}
        onUserTypingSignal={ws.socialCircle.signalUserTyping}
        onUserChatInteraction={(msgText, meta) => {
          void sendCoreOsEvent('chat_message', {
            text: msgText,
            roomId: meta.roomId || ws.activeRoomId || undefined,
            subsite: ws.activeSubsite,
          });
          const circleTargetId =
            meta.targetUid && meta.targetUid.startsWith('circle-')
              ? (meta.targetUid.replace('circle-', '') as 'noa' | 'omer' | 'daniel' | 'maya')
              : null;
          if (meta.isPersonalDm && !circleTargetId) {
            ws.livingProfile.ingestText(msgText, 'chat');
            ws.socialCircle.signalUserTyping();
            return;
          }
          ws.socialCircle.recordInteraction('chat', ws.activeHub.shortLabelHe, msgText, {
            threadId: meta.roomId,
            userId: ws.authUser?.uid || ws.otpSession?.user.uid || null,
            lockedPersonaId: circleTargetId,
            recentMessages: meta.recentMessages,
          });
        }}
      />
    </Suspense>
  );
}

/**
 * Primary Center Workspace Renderer.
 * Switches cleanly between Entity Hubs, Spirituality, Video, Games, Inbox, Profile, Home Feed, and Vertical Subsites.
 * Uses logical padding (`md:pe-[352px]`) when desktop chat rail is docked so RTL and LTR align seamlessly.
 */
export function FeedWorkspace({ ws }: { ws: PortalWorkspace }) {
  const renderHomeFeed = () => {
    const passportMatches = ws.livingProfile.getMatchedOffers(
      'passport',
      ws.explicitTravelZoneSelected ? ws.travelZoneId : null,
      1,
    );
    const dealsMatches = ws.livingProfile.getMatchedOffers('deals', null, 4);
    const digestMatches = ws.livingProfile.getMatchedOffers('digest', null, 1);

    return (
      <PortalHomeHub
        profile={ws.effectiveProfile}
        isSignedIn={ws.isEffectivelySignedIn}
        detectedCity={ws.detectedCity}
        travelZoneId={ws.travelZoneId}
        passportOffer={passportMatches[0] || null}
        dealsOffers={dealsMatches}
        digestOffer={digestMatches[0] || null}
        isDigestChipDismissed={ws.livingProfile.isDigestChipDismissed}
        onDismissDigestChip={ws.livingProfile.dismissDigestChip}
        onClickAffiliateOffer={ws.livingProfile.markOfferCooldown}
        sortMode={ws.globalSortMode}
        onChangeSortMode={ws.setGlobalSortMode}
        onSelectTravelZone={ws.handleSelectTravelZone}
        onLaunchTravelGroup={(zoneId, groupName) => {
          const zone = getGlobalTravelZone(zoneId);
          ws.handleSelectTravelZone(zoneId);
          ws.setActiveRoomId(zone.chatRoomId);
          ws.handleSelectHub(zone.recommendedSubsite);
          ws.setSearchQuery('');
          ws.notify(`נכנסת לקהילת "${groupName}" (${zone.shortHe})`);
        }}
        personalSpace={ws.personalSpace}
        userBelonging={loadUserBelonging()}
        streakDays={ws.streakDays}
        karmaPoints={ws.karmaPoints}
        myOwnPostsCount={ws.myOwnPostsCount}
        unreadNotifications={ws.notifications.filter((n) => !n.read)}
        unreadBySubsite={ws.unreadBySubsite}
        recentPosts={ws.curatedPosts.slice(0, 24)}
        communityMembers={ws.communityMembers}
        friendUids={ws.friendUids}
        activeSubsite={ws.activeSubsite}
        isHomeHubOpen={ws.showHomeHubOverview}
        likedPostIds={ws.likedPostIds}
        isMediaPlaying={ws.mediaPlayback.isPlaying}
        mediaPlaybackTitle={ws.mediaPlayback.titleHe}
        onSelectSubsite={ws.handleSelectHub}
        onSelectSubItem={ws.handleSelectDrawerSubItem}
        onToggleHobby={(hobbyId) => {
          const exists = ws.personalSpace.hobbies.includes(hobbyId);
          const nextSpace: PersonalSpaceData = {
            ...ws.personalSpace,
            hobbies: exists
              ? ws.personalSpace.hobbies.filter((h) => h !== hobbyId)
              : [...ws.personalSpace.hobbies, hobbyId].slice(0, 8),
          };
          ws.setPersonalSpace(nextSpace);
          savePersonalSpace(ws.authUser?.uid || null, nextSpace);
        }}
        onOpenPersonalSpace={(tab = 'avatar') => {
          ws.setPersonalSpaceTab(tab);
          ws.setPersonalSpaceOpen(true);
        }}
        onOpenNewPost={() => {
          if (ws.traditionSettings.shabbatQuietMode) {
            ws.notify('מצב שבת שקט (קריאה בלבד) פעיל — ניתן לכבות אותו בראש הפיד כדי לפרסם');
            return;
          }
          ws.setComposerPrefill(null);
          ws.setComposerOpen(true);
        }}
        onOpenQuickPost={(mode, prefill) => {
          if (prefill?.subsite) {
            ws.setActiveSubsite(prefill.subsite);
          } else if (mode === 'meme') {
            ws.setActiveSubsite('meme');
          } else if (mode === 'question') {
            ws.setActiveSubsite('ask');
          } else if (mode === 'music' || mode === 'video' || mode === 'photo') {
            ws.setActiveSubsite('forum');
          }
          ws.setComposerPrefill({
            focusMode: mode,
            title: prefill?.title,
            body: prefill?.body,
          });
          ws.setComposerOpen(true);
        }}
        onOpenMyPosts={() => ws.setMyPostsOpen(true)}
        onOpenQuickSetup={() => {
          ws.setProfileModalTab('profile');
          ws.setProfileModalOpen(true);
        }}
        onOpenNotification={ws.handleOpenNotification}
        onOpenPost={(post) => {
          ws.markPostSeen(post.id);
          ws.handleSelectHub(post.subsite);
          ws.setHighlightedArticleId(post.id);
        }}
        onLikePost={(postId) => {
          ws.markPostSeen(postId);
          return ws.handleLikePostById(postId);
        }}
        onSharePost={ws.handleSharePost}
        onStartDirectChat={(uid, name, prompt) => void ws.handleStartDirectChat(uid, name, prompt)}
        onOpenProfilePeek={ws.setPeekProfile}
        onStoryReactionXp={(labelHe) => ws.awardCompanionXp(5, labelHe)}
        onOpenMusicDock={() => ws.setDockOpenSignal((n) => n + 1)}
        onOpenProfile={() => ws.openProfileSection('overview')}
        onPlayMusic={(url, title) => ws.handlePlayMediaUrl(url, title)}
        onRequireLogin={() => ws.setLoginV3ModalOpen(true)}
        onEnterTopicRoom={(roomId, roomTitleHe) => {
          ws.setActiveRoomId(roomId);
          ws.handleOpenLiveChat();
          if (roomTitleHe) ws.notify(`נכנסת לחדר החי: ${roomTitleHe}`);
        }}
        onDismissToFeed={() => ws.setShowHomeHubOverview(false)}
        onOpenChat={ws.handleOpenLiveChat}
        onJoinHeadsetLounge={ws.handleJoinHeadsetAudio}
        onJoinVideoCall={ws.handleJoinRoomVideoCall}
        onOpenReelsVideo={() => {
          ws.setActiveTab('video');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenGames={() => {
          ws.setActiveTab('games');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenElaboration={ws.openElaboration}
        liveTrends={ws.brokerTrends?.trendingTopics || []}
        realFriendsCount={ws.liveFriendshipsCount}
        userLocale={ws.userLocation.locale}
        userTimeZone={ws.userLocation.timeZone}
        claimedToday={ws.claimedToday}
        justCelebratedStreak={ws.justCelebratedStreak}
        onClaimDailyStreak={() => {
          const ok = ws.claimDailyStreak();
          if (ok) {
            emitPetHappyHop();
            ws.notify('כל הכבוד! +15 נקודות קארמה נוספו לרצף היומי שלך 🔥');
          }
          return ok;
        }}
        onReportPost={ws.openReportModalForPost}
        onQuickPublishAnonymous={async ({ mood, title, body, city }) => {
          ws.livingProfile.ingestText(`${title} ${body}`, 'post');
          if (!ws.authUser) {
            ws.setLoginV3ModalOpen(true);
            return;
          }
          const catMap = {
            confession: 'וידויים וסודות',
            dilemma: 'דילמות אישיות',
            advice: 'התייעצות כללית',
            secret_praise: 'פרגון ואהבה',
          } as const;
          await ws.createPortalPost({
            subsite: 'ask',
            category: catMap[mood] || 'דילמות אישיות',
            title,
            body,
            city,
            price: 0,
            imageUrl: '',
            isAnonymous: true,
            pollOptions: [],
          });
        }}
        traditionLevel={ws.traditionSettings.traditionLevel}
        shabbatQuietMode={ws.traditionSettings.shabbatQuietMode}
        onToggleShabbatQuietMode={() => {
          const next = {
            ...ws.traditionSettings,
            shabbatQuietMode: !ws.traditionSettings.shabbatQuietMode,
          };
          ws.handleUpdateTraditionSettings(next);
          ws.notify(
            next.shabbatQuietMode
              ? 'מצב שבת שקט הופעל — פרסום והתראות הושהו זמנית'
              : 'מצב שבת שקט כובה — חזרה לפעילות רגילה',
          );
        }}
        onOpenSpirituality={() => ws.handleOpenSpirituality('tradition')}
        onOpenSpiritualityModule={(mod, sec) =>
          ws.handleOpenSpirituality(mod, sec ? { utilitySection: sec } : undefined)
        }
        liveRefreshIntervalSec={ws.liveRefreshPrefs.refreshIntervalSec}
        liveRefreshPaused={ws.liveRefreshPrefs.paused}
        onChangeLiveRefreshInterval={(sec) =>
          ws.handleUpdateLiveRefreshPrefs({ ...ws.liveRefreshPrefs, refreshIntervalSec: sec })
        }
        onToggleLiveRefreshPaused={() => {
          const next = { ...ws.liveRefreshPrefs, paused: !ws.liveRefreshPrefs.paused };
          ws.handleUpdateLiveRefreshPrefs(next);
          ws.notify(next.paused ? 'רענון אוטומטי הושהה' : 'רענון אוטומטי חי הופעל');
        }}
        onNotify={ws.notify}
        onOpenInviteFriends={
          ws.authUser
            ? () => {
                ws.setOnboardingStep(2);
                ws.setOnboardingOpen(true);
              }
            : undefined
        }
      />
    );
  };

  return (
    <div
      className={`w-full max-w-[1880px] mx-auto min-h-[calc(100dvh-52px)] md:min-h-[calc(100dvh-56px)] overflow-x-clip ${
        ws.desktopChatDocked ? 'md:pe-[352px]' : ''
      }`}
    >
      <main className="relative z-10 w-full max-w-full overflow-x-clip px-2.5 sm:px-5 lg:px-6 pt-2 pb-24 md:pb-16">
        {ws.globalConfig.globalAnnouncementActive &&
          ws.globalConfig.globalAnnouncementText.trim() && (
            <div className="mb-4 px-4 py-2.5 rounded-2xl theme-accent-btn text-xs font-medium">
              {ws.globalConfig.globalAnnouncementText}
            </div>
          )}

        {ws.activeEntityView?.kind === 'topic' ? (
          <ErrorBoundary compact fallbackTitle="שגיאה בטעינת מרכז הנושא">
            <Suspense
              fallback={
                <div className="p-10 text-center text-xs text-[var(--text-secondary)]">
                  טוען מרכז נושא...
                </div>
              }
            >
              <TopicEntityHub
                activeTag={ws.activeEntityView.tag}
                allPosts={ws.allPosts}
                selectedCity={ws.detectedCity}
                currentUserName={ws.effectiveProfile?.displayName || 'את/ה'}
                onSelectTag={(tag) => ws.setActiveEntityView({ kind: 'topic', tag })}
                onOpenPostSubsite={(sub) => ws.handleSelectHub(sub)}
                onOpenCreator={(authorId, authorName) =>
                  ws.handleOpenCreatorHub(authorId, authorName)
                }
                onBackHome={() => {
                  ws.setActiveEntityView(null);
                  ws.setActiveTab('home');
                }}
                onNotify={ws.notify}
              />
            </Suspense>
          </ErrorBoundary>
        ) : ws.activeEntityView?.kind === 'creator' ? (
          <ErrorBoundary compact fallbackTitle="שגיאה בטעינת עמוד הכותב">
            <Suspense
              fallback={
                <div className="p-10 text-center text-xs text-[var(--text-secondary)]">
                  טוען פרופיל כותב...
                </div>
              }
            >
              <CreatorProfileHub
                authorId={ws.activeEntityView.authorId}
                authorNameFallback={ws.activeEntityView.authorName}
                allPosts={ws.allPosts}
                communityMembers={ws.communityMembers}
                currentUserName={ws.effectiveProfile?.displayName || 'את/ה'}
                selectedCity={ws.detectedCity}
                onOpenPostSubsite={(sub) => ws.handleSelectHub(sub)}
                onStartDirectChat={(uid, name) => void ws.handleStartDirectChat(uid, name)}
                onOpenTopic={ws.handleOpenTopicHub}
                onBackHome={() => {
                  ws.setActiveEntityView(null);
                  ws.setActiveTab('home');
                }}
                onNotify={ws.notify}
              />
            </Suspense>
          </ErrorBoundary>
        ) : ws.activeTab === 'spirituality' ? (
          <ErrorBoundary compact fallbackTitle="שגיאה בטעינת מתחם רוחניות וכלים">
            <Suspense
              fallback={
                <div className="p-10 text-center text-xs text-[var(--text-secondary)]">
                  טוען מתחם רוחניות וכלים...
                </div>
              }
            >
              <SpiritualityAndToolsHub
                initialModule={ws.spiritualityModule}
                initialSign={ws.spiritualitySign}
                initialUtilitySection={ws.spiritualityUtilitySection}
                initialPrayerContext={ws.spiritualityPrayerContext}
                prayerContextNonce={ws.spiritualityPrayerNonce}
                selectedCity={ws.detectedCity}
                onChangeCity={(city) => {
                  ws.setDetectedCity(city);
                  ws.setManualUserLocation(city);
                  ws.notify(`המיקום עודכן ל-${city}`);
                }}
                currentUserName={ws.effectiveProfile?.displayName || 'את/ה'}
                onOpenParashaDiscussion={(parashaHe) => {
                  ws.handleSelectHub('news');
                  ws.notify(`נפתח מדור פרשת השבוע (${parashaHe})`);
                }}
                onOpenNews={() => ws.handleSelectHub('news')}
                onBackHome={ws.handleSelectHomeOverview}
                onNotify={ws.notify}
                onSelectAuthor={(name) => ws.handleOpenCreatorHub(`author-${name}`, name)}
                onActiveModuleChange={ws.setSpiritualityModule}
              />
            </Suspense>
          </ErrorBoundary>
        ) : ws.activeTab === 'video' ? (
          <ErrorBoundary compact fallbackTitle="שגיאה בטעינת מתחם הווידאו והרילס">
            <Suspense
              fallback={
                <div className="p-10 text-center text-xs text-[var(--text-secondary)]">
                  טוען מתחם וידאו...
                </div>
              }
            >
              <ReelsAndVideoHub
                onShareVideoToFeed={(title, url, description) => {
                  ws.setActiveTab('home');
                  ws.setShowHomeHubOverview(false);
                  ws.setActiveSubsite('forum');
                  ws.setComposerPrefill({
                    title: title.slice(0, VALIDATION_LIMITS.titleMax),
                    body: description,
                    mediaUrl: url,
                    focusMode: 'default',
                  });
                  ws.setComposerOpen(true);
                }}
                onNotify={ws.notify}
                onOpenProfilePeek={ws.setPeekProfile}
                onReelCommentXp={(labelHe) => ws.awardCompanionXp(5, labelHe)}
                currentUserName={ws.effectiveProfile?.displayName || 'את/ה'}
                currentUserAvatar={ws.effectiveProfile?.avatarUrl || ''}
              />
            </Suspense>
          </ErrorBoundary>
        ) : ws.activeTab === 'games' ? (
          <ErrorBoundary compact fallbackTitle="שגיאה בטעינת מתחם המשחקים">
            <Suspense
              fallback={
                <div className="p-10 text-center text-xs text-[var(--text-secondary)]">
                  טוען מתחם משחקים...
                </div>
              }
            >
              <GamesHubSubsite
                onAwardXp={ws.awardCompanionXp}
                liveTriviaQuestion={ws.brokerTrends?.triviaQuestion || null}
                animalsDb={ws.brokerTrends?.animalsDb || []}
                currentUserName={
                  ws.currentUserProfile?.displayName || ws.authUser?.displayName || undefined
                }
                currentUserAvatar={
                  ws.currentUserProfile?.avatarUrl || ws.authUser?.photoURL || undefined
                }
                currentUserCity={ws.currentUserProfile?.city || ws.detectedCity}
                currentUserStreak={ws.streakDays}
                currentUserKarma={ws.karmaPoints}
              />
            </Suspense>
          </ErrorBoundary>
        ) : ws.activeTab === 'inbox' ? (
          <div className="max-w-[1180px] mx-auto">
            <ErrorBoundary key="view-inbox" compact fallbackTitle="שגיאה בטעינת תיבת הדואר וההתראות">
              <Suspense
                fallback={
                  <div className="min-h-[300px] flex items-center justify-center rounded-2xl milk-glass-surface text-xs font-semibold text-[var(--text-secondary)]">
                    טוען תיבת דואר והתראות...
                  </div>
                }
              >
                <CrossHubInboxView
                  activeSubsite={ws.activeSubsite}
                  currentUid={ws.effectiveUid}
                  notifications={ws.notifications}
                  directRooms={[...ws.simDirectChatRooms, ...ws.liveDirectRooms]}
                  matchedProfiles={ws.matchedProfiles}
                  unreadCountByRoom={ws.unreadCountByRoom}
                  onMarkAllRead={ws.markAllRead}
                  onMarkNotificationRead={ws.markRead}
                  onOpenNotification={ws.handleOpenNotification}
                  onOpenDirectRoom={(roomId) => {
                    ws.setActiveRoomId(roomId);
                    ws.handleOpenLiveChat();
                  }}
                  onStartDirectChat={(uid, name, prompt) =>
                    void ws.handleStartDirectChat(uid, name, prompt)
                  }
                  onQuickReplyDirectRoom={(roomId, text) => {
                    if (isSimulatedDmRoomId(roomId)) {
                      ws.handleSendSimMessage(roomId, text);
                      bumpDailyMission('social_reply', 1, 'max');
                      ws.notify('התגובה נשלחה מהתיבה! 💬');
                    } else {
                      ws.setActiveRoomId(roomId);
                      ws.setDesktopChatDocked(true);
                    }
                  }}
                  onQuickReplyToPost={ws.handleQuickReplyToPostFromInbox}
                  onRequireLogin={() => ws.setLoginV3ModalOpen(true)}
                />
              </Suspense>
            </ErrorBoundary>
          </div>
        ) : ws.activeTab === 'you' ? (
          <div className="max-w-[1180px] mx-auto">
            <ErrorBoundary key="view-you" compact fallbackTitle="שגיאה בטעינת הפרופיל והגדרות החשבון">
              <YouAccountView
                isSignedIn={ws.isEffectivelySignedIn}
                signingIn={ws.signingIn}
                authMethodLabel={
                  ws.authUser ? 'חשבון Google' : ws.otpSession ? 'קוד חד-פעמי למייל' : 'אורח'
                }
                userEmail={ws.effectiveEmail}
                profile={ws.effectiveProfile}
                actualRole={ws.actualRole}
                canOpenGovernance={ws.canOpenGovernance}
                detectedCity={ws.detectedCity}
                streakDays={ws.streakDays}
                karmaPoints={ws.karmaPoints}
                myPostsCount={ws.myOwnPostsList.length}
                savedCount={ws.favoritePostIds.size}
                theme={ws.theme}
                ambianceId={ws.ambianceId}
                cookieDomainLabel={ws.ssoInfo.cookieDomain}
                ambientAudioOn={ws.ambientNature.anyActive}
                crittersVisible={ws.crittersVisible}
                ambientWindowEnabled={ws.smartAmbient.enabled}
                travelZoneId={ws.travelZoneId}
                initialSection={ws.profileInitialTab}
                initialSettingsSection={ws.profileInitialSettingsTab}
                myPosts={ws.myOwnPostsList}
                savedPosts={ws.savedPostsList}
                upvotedPosts={ws.upvotedPostsList}
                pinnedInterests={ws.pinnedInterests}
                blockedTags={ws.blockedTags}
                onTogglePinInterest={ws.handleTogglePinInterest}
                onToggleBlockPolitical={ws.handleToggleBlockPolitical}
                onRemoveBlockedTag={ws.handleRemoveBlockedTag}
                onSelectTravelZone={ws.handleSelectTravelZone}
                onOpenPost={(post) => {
                  ws.handleSelectHub(post.subsite);
                  ws.setHighlightedArticleId(post.id);
                }}
                onOpenNewPost={() => {
                  ws.setComposerPrefill(null);
                  ws.setComposerOpen(true);
                }}
                onShareProfile={() => {
                  const url = `${window.location.origin}/?profile=${encodeURIComponent(
                    ws.effectiveProfile?.handle || 'me',
                  )}`;
                  if (navigator.clipboard) void navigator.clipboard.writeText(url).catch(() => {});
                  ws.notify('קישור הפרופיל הועתק לשיתוף!');
                }}
                onToggleAmbientAudio={ws.handleToggleAmbientAudio}
                onToggleCritters={ws.handleToggleCritters}
                onToggleAmbientWindow={() => {
                  ws.smartAmbient.toggleEnabled();
                  ws.notify(
                    !ws.smartAmbient.enabled
                      ? 'חלון האווירה החכם הופעל'
                      : 'חלון האווירה החכם כובה',
                  );
                }}
                onSignInGoogle={() => ws.setLoginV3ModalOpen(true)}
                onSignOut={() => void ws.handleSignOut()}
                onOpenEditProfile={() => {
                  ws.setProfileModalTab('profile');
                  ws.setProfileModalOpen(true);
                }}
                onOpenPrivacyData={() => {
                  ws.setProfileModalTab('privacy');
                  ws.setProfileModalOpen(true);
                }}
                onOpenMyPosts={() => ws.setMyPostsOpen(true)}
                onOpenPersonalSpace={() => {
                  ws.setPersonalSpaceTab('avatar');
                  ws.setPersonalSpaceOpen(true);
                }}
                onOpenMediaDock={() => ws.setDockOpenSignal((n) => n + 1)}
                onOpenGovernance={() => ws.setGovernanceOpen(true)}
                onToggleTheme={() => ws.setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                onSelectAmbiance={ws.handleSelectSkin}
                communityMembers={ws.communityMembers}
                onOpenProfilePeek={ws.setPeekProfile}
                onStartDirectChat={(uid, name, prompt) =>
                  void ws.handleStartDirectChat(uid, name, prompt)
                }
                onSendFlowerXp={(name) => {
                  ws.awardCompanionXp(5, `פרח ל-${name}`);
                  ws.notify(`שלחת פרח ל-${name}! 🌸 (+5 XP)`);
                }}
                onFeedAnimal={() => {
                  ws.setFeedAnimalSignal((n) => n + 1);
                  ws.notify('זרקת פינוק טרופי לחיות ה-3D! 🥭');
                }}
                traditionSettings={ws.traditionSettings}
                onChangeTraditionSettings={(next) => {
                  ws.handleUpdateTraditionSettings(next);
                  ws.notify(
                    `מצב חוויה ומסורת עודכן: ${TRADITION_LEVEL_META[next.traditionLevel].labelHe}`,
                  );
                }}
                userProfileRecord={ws.userProfileRecord}
                onUpdateUserProfileRecord={async (patch) => {
                  if (!ws.effectiveUid) return;
                  const bearerToken =
                    ws.otpSession?.token ||
                    (await ws.authUser?.getIdToken?.().catch(() => null)) ||
                    null;
                  const updated = await upsertUserProfileRecord(
                    { id: ws.effectiveUid, ...patch },
                    bearerToken,
                  );
                  ws.setUserProfileRecord(updated);
                  if (
                    typeof patch.alt_nickname === 'string' ||
                    typeof patch.use_alt_nickname_default === 'boolean'
                  ) {
                    ws.setPersonaAlias((prev) => ({
                      enabled:
                        typeof patch.use_alt_nickname_default === 'boolean'
                          ? patch.use_alt_nickname_default
                          : prev.enabled,
                      aliasName:
                        typeof patch.alt_nickname === 'string' && patch.alt_nickname.trim()
                          ? patch.alt_nickname.trim().slice(0, 32)
                          : prev.aliasName,
                    }));
                  }
                  ws.notify('הגדרות החשבון והכינוי נשמרו בהצלחה');
                }}
                onReplayOnboardingTour={() => {
                  ws.setOnboardingStep(1);
                  ws.setOnboardingOpen(true);
                }}
                onDeleteAccount={async () => {
                  if (!ws.effectiveUid) return;
                  const bearerToken =
                    ws.otpSession?.token ||
                    (await ws.authUser?.getIdToken?.().catch(() => null)) ||
                    null;
                  await deleteUserProfileAccount(ws.effectiveUid, bearerToken);
                  if (ws.authUser) {
                    const delBatch = writeBatch(db);
                    delBatch.delete(doc(db, 'datingCards', ws.authUser.uid));
                    delBatch.delete(doc(db, 'publicProfiles', ws.authUser.uid));
                    await delBatch.commit().catch(() => {});
                  }
                  ws.setUserProfileRecord(null);
                  ws.notify('הפרופיל והחשבון שלך נמחקו בהצלחה. מתנתק...');
                  await ws.handleSignOut();
                }}
              />
            </ErrorBoundary>
          </div>
        ) : (
          <div className={ws.showHomeHubOverview ? 'w-full' : 'max-w-[1260px] mx-auto'}>
            <ErrorBoundary
              key={`subsite-${ws.showHomeHubOverview ? 'home' : ws.activeSubsite}`}
              compact
              fallbackTitle={`שגיאה זמנית בטעינת ${
                ws.showHomeHubOverview ? 'הפיד הראשי' : ws.activeHub.shortLabelHe
              }`}
            >
              <Suspense
                fallback={
                  <div className="p-12 text-center text-xs font-semibold text-[var(--accent)]">
                    טוען את המתחם...
                  </div>
                }
              >
                {ws.showHomeHubOverview ? renderHomeFeed() : <SubsiteRouter ws={ws} />}
              </Suspense>
            </ErrorBoundary>
          </div>
        )}
      </main>
    </div>
  );
}
