import { lazy } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  increment,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { useLocale } from '../../core/locale/LocaleContext';
import { GIRLS_SEED_POSTS } from '../../data/newSubsitesSeed';
import { INITIAL_BABYLEE_PROFILES, INITIAL_SHLISH_PROFILES } from '../../data/portalSeed';
import { db } from '../../firebase';
import { VALIDATION_LIMITS, type RssArticle } from '../../types/portal';
import type { PortalWorkspace } from '../shell/usePortalWorkspace';

const PostFeedSubsite = lazy(() =>
  import('../../components/PostFeedSubsite').then((m) => ({ default: m.PostFeedSubsite })),
);
const JobsSubsite = lazy(() =>
  import('../../components/JobsSubsite').then((m) => ({ default: m.JobsSubsite })),
);
const PartnersSubsite = lazy(() =>
  import('../../components/PartnersSubsite').then((m) => ({ default: m.PartnersSubsite })),
);
const NightlifeSubsite = lazy(() =>
  import('../../components/NightlifeSubsite').then((m) => ({ default: m.NightlifeSubsite })),
);
const ProudSubsite = lazy(() =>
  import('../../components/ProudSubsite').then((m) => ({ default: m.ProudSubsite })),
);
const GirlsSubsite = lazy(() =>
  import('../../components/GirlsSubsite').then((m) => ({ default: m.GirlsSubsite })),
);
const DatingSubsite = lazy(() =>
  import('../../components/DatingSubsite').then((m) => ({ default: m.DatingSubsite })),
);
const ShlishSubsite = lazy(() =>
  import('../../components/ShlishSubsite').then((m) => ({ default: m.ShlishSubsite })),
);
const BabyleeSubsite = lazy(() =>
  import('../../components/BabyleeSubsite').then((m) => ({ default: m.BabyleeSubsite })),
);
const NewsSecuritySubsite = lazy(() =>
  import('../../components/NewsSecuritySubsite').then((m) => ({ default: m.NewsSecuritySubsite })),
);
const StageSubsite = lazy(() =>
  import('../../components/StageSubsite').then((m) => ({ default: m.StageSubsite })),
);
const SchoolSuxSubsite = lazy(() =>
  import('../../components/SchoolSuxSubsite').then((m) => ({ default: m.SchoolSuxSubsite })),
);
const HevreSubsite = lazy(() =>
  import('../../components/HevreSubsite').then((m) => ({ default: m.HevreSubsite })),
);
const MekusharimSubsite = lazy(() =>
  import('../../components/MekusharimSubsite').then((m) => ({ default: m.MekusharimSubsite })),
);
const Sector51Subsite = lazy(() =>
  import('../../components/Sector51Subsite').then((m) => ({ default: m.Sector51Subsite })),
);

/**
 * Lazy-loaded vertical subsite router.
 * Respects active RegionPack feature flags (e.g. `shlish` falls back cleanly to `dating` when `features.shidduch === false`).
 */
export function SubsiteRouter({ ws }: { ws: PortalWorkspace }) {
  const { features } = useLocale();
  const effectiveSubsite =
    ws.activeSubsite === 'shlish' && !features.shidduch ? 'dating' : ws.activeSubsite;

  switch (effectiveSubsite) {
    case 'forum':
    case 'marketplace':
    case 'tips':
    case 'ask':
    case 'meme':
      return (
        <PostFeedSubsite
          subsite={effectiveSubsite}
          posts={ws.curatedPosts}
          externalSortMode={ws.globalSortMode}
          orchestratedComments={ws.combinedCommentsMap}
          searchQuery={ws.searchQuery}
          detectedCity={ws.detectedCity}
          currentUid={ws.authUser?.uid || null}
          isAdmin={ws.isActualGlobalAdmin}
          canModerateSubsite={ws.canModerateActiveSubsite}
          canUseEditorialPersonas={ws.canUseEditorialPersonas}
          systemPersonas={ws.systemPersonas}
          hasAppliedForSubsite={ws.appliedSubsites.has(effectiveSubsite)}
          onApplyModerator={() => {
            if (!ws.authUser) {
              void ws.handleGoogleSignIn();
              return;
            }
            ws.setApplyModSubsite(effectiveSubsite);
          }}
          onPinPost={ws.handlePinPost}
          likedPostIds={ws.likedPostIds}
          favoritePostIds={ws.favoritePostIds}
          followedPostIds={ws.followedPostIds}
          votedPollMap={ws.votedPollMap}
          votesMap={ws.votesMap}
          highlightedArticleId={ws.highlightedArticleId}
          prefillDraft={effectiveSubsite === 'forum' ? ws.prefillForumDraft : null}
          onClearPrefillDraft={() => ws.setPrefillForumDraft(null)}
          onCreatePost={ws.createPortalPost}
          onUpdatePost={ws.handleUpdatePost}
          onDeletePost={(postId) => ws.handleDeletePost(postId)}
          onSharePost={ws.handleSharePost}
          onReactPost={ws.handleReactPost}
          onVoteKarma={(targetKey, dir) => {
            ws.voteOnTarget(targetKey, dir);
          }}
          onToggleFavorite={ws.handleToggleFavorite}
          onToggleFollowPost={ws.toggleFollowPost}
          onAddComment={(post, body, isAnon) => ws.handleAddComment(post.id, body, isAnon)}
          onDeleteComment={ws.handleDeleteComment}
          onMessageAuthor={(post, prompt) =>
            ws.handleStartDirectChat(post.authorId, post.authorName, prompt)
          }
          onRequireLogin={() => void ws.handleGoogleSignIn()}
          getPostStat={ws.getPostStat}
          onRecordView={ws.recordPostView}
          authorStatsSummary={ws.authorStatsSummary}
          onNavigateSubsite={ws.handleSelectHub}
          nativeSlotCards={ws.feedNativeCards}
          showNativeSlots={ws.feedNativeCards.length > 0}
          canTrackNativeMetrics={ws.privacyConsent.analyticsPersonalization}
          onReportPost={ws.openReportModalForPost}
          communityMembers={ws.communityMembers}
          onOpenProfilePeek={ws.setPeekProfile}
          hasMoreRemotePosts={ws.hasMoreLivePosts}
          loadingMoreRemotePosts={ws.loadingMorePosts}
          onLoadMoreRemotePosts={ws.loadMorePosts}
        />
      );

    case 'jobs':
      return (
        <JobsSubsite
          posts={ws.curatedPosts}
          commentsByPost={ws.combinedCommentsMap}
          currentUserUid={ws.authUser?.uid || null}
          myProfile={ws.currentUserProfile}
          searchQuery={ws.searchQuery}
          selectedCity={ws.detectedCity}
          onRequestAuth={() => void ws.handleGoogleSignIn()}
          onCreatePost={ws.createPortalPost}
          onDeletePost={ws.handleDeletePost}
          onLikePost={ws.handleLikePostById}
          onAddComment={ws.handleAddComment}
          onStartDirectChat={(uid, name) => void ws.handleStartDirectChat(uid, name)}
          onReportPost={ws.openReportModalForPost}
        />
      );

    case 'partners':
      return (
        <PartnersSubsite
          posts={ws.curatedPosts}
          commentsByPost={ws.combinedCommentsMap}
          currentUserUid={ws.authUser?.uid || null}
          myProfile={ws.currentUserProfile}
          searchQuery={ws.searchQuery}
          selectedCity={ws.detectedCity}
          onRequestAuth={() => void ws.handleGoogleSignIn()}
          onCreatePost={ws.createPortalPost}
          onDeletePost={ws.handleDeletePost}
          onLikePost={ws.handleLikePostById}
          onAddComment={ws.handleAddComment}
          onStartDirectChat={(uid, name) => void ws.handleStartDirectChat(uid, name)}
        />
      );

    case 'nightlife':
      return (
        <NightlifeSubsite
          posts={ws.curatedPosts}
          commentsByPost={ws.combinedCommentsMap}
          currentUserUid={ws.authUser?.uid || null}
          currentUserProfile={ws.effectiveProfile}
          searchQuery={ws.searchQuery}
          onRequestAuth={() => void ws.handleGoogleSignIn()}
          onStartDirectChat={(uid, name, prompt) =>
            void ws.handleStartDirectChat(uid, name, prompt)
          }
          onOpenProfilePeek={ws.setPeekProfile}
          onCreatePost={ws.createPortalPost}
          onDeletePost={ws.handleDeletePost}
          onLikePost={ws.handleLikePostById}
          onAddComment={ws.handleAddComment}
        />
      );

    case 'proud':
      return (
        <ProudSubsite
          posts={ws.curatedPosts}
          commentsByPost={ws.combinedCommentsMap}
          currentUserUid={ws.authUser?.uid || null}
          myProfile={ws.currentUserProfile}
          searchQuery={ws.searchQuery}
          selectedCity={ws.detectedCity}
          onRequestAuth={() => void ws.handleGoogleSignIn()}
          onCreatePost={ws.createPortalPost}
          onDeletePost={ws.handleDeletePost}
          onLikePost={ws.handleLikePostById}
          onAddComment={ws.handleAddComment}
          onStartDirectChat={(uid, name) => void ws.handleStartDirectChat(uid, name)}
        />
      );

    case 'girls':
      return (
        <GirlsSubsite
          posts={ws.allGirlsPosts}
          commentsByPost={ws.combinedCommentsMap}
          currentUserUid={ws.authUser?.uid || null}
          myProfile={ws.currentUserProfile}
          isAdmin={ws.isActualGlobalAdmin}
          canAccess={ws.canAccessGirls}
          searchQuery={ws.searchQuery}
          selectedCity={ws.detectedCity}
          onRequestAuth={() => void ws.handleGoogleSignIn()}
          onUpdateGender={ws.handleUpdateGender}
          onReturnToForum={() => ws.handleSelectHub('forum')}
          onCreateGirlsPost={ws.createGirlsPost}
          onDeleteGirlsPost={async (postId) => {
            if (!ws.authUser) return;
            await deleteDoc(doc(db, 'girlsPosts', postId));
            ws.notify('הפוסט נמחק');
          }}
          onLikeGirlsPost={async (postId) => {
            const next = new Set(ws.likedPostIds);
            if (next.has(postId)) next.delete(postId);
            else next.add(postId);
            ws.setLikedPostIds(next);
          }}
          onAddGirlsComment={async (postId, body, isAnon) => {
            if (!ws.authUser || !ws.currentUserProfile) {
              await ws.handleGoogleSignIn();
              return;
            }
            const clean = body.trim().slice(0, VALIDATION_LIMITS.commentMax);
            if (!clean) return;
            const isSeed = GIRLS_SEED_POSTS.some((p) => p.id === postId);
            if (isSeed) {
              ws.setLiveCommentsByPost((prev) => ({
                ...prev,
                [postId]: [
                  ...(prev[postId] || []),
                  {
                    id: `local-${Date.now()}`,
                    postId,
                    authorId: ws.authUser!.uid,
                    authorName: isAnon ? 'אנונימית' : ws.currentUserProfile!.displayName,
                    authorAvatar: isAnon ? '' : ws.currentUserProfile!.avatarUrl,
                    body: clean,
                    isAnonymous: isAnon,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }));
              return;
            }
            const girlsCommentBatch = writeBatch(db);
            const girlsCommentRef = doc(collection(db, 'girlsPosts', postId, 'comments'));
            girlsCommentBatch.set(girlsCommentRef, {
              postId,
              authorId: ws.authUser.uid,
              authorName: isAnon ? 'אנונימית' : ws.currentUserProfile.displayName,
              authorAvatar: isAnon ? '' : ws.currentUserProfile.avatarUrl,
              body: clean,
              isAnonymous: isAnon,
              createdAt: serverTimestamp(),
            });
            girlsCommentBatch.update(doc(db, 'girlsPosts', postId), {
              commentsCount: increment(1),
              updatedAt: serverTimestamp(),
            });
            await girlsCommentBatch.commit();
          }}
        />
      );

    case 'dating':
      return (
        <DatingSubsite
          profiles={ws.liveDatingCards}
          myProfile={ws.currentUserProfile}
          currentUid={ws.authUser?.uid || null}
          myTopics={ws.currentUserProfile?.topics}
          detectedCity={ws.detectedCity}
          likedUids={ws.datingLikedUids}
          matchedUids={ws.matchedUids}
          onLikeProfile={ws.handleLikeDatingProfile}
          onStartDirectChat={(target, prompt) =>
            ws.handleStartDirectChat(target.uid, target.displayName, prompt)
          }
          onSaveInlineDatingProfile={async (core) => {
            await ws.handleSaveProfile(core);
          }}
          onOpenChatDrawer={ws.handleOpenLiveChat}
          onNavigateSubsite={ws.handleSelectHub}
          onRequireLogin={() => void ws.handleGoogleSignIn()}
          requestedIntentFilter={ws.requestedDatingIntent}
          onReportProfile={ws.openReportModalForProfile}
        />
      );

    case 'shlish':
      return (
        <ShlishSubsite
          profiles={INITIAL_SHLISH_PROFILES}
          currentUid={ws.authUser?.uid || null}
          detectedCity={ws.detectedCity}
          likedUids={ws.datingLikedUids}
          matchedUids={ws.matchedUids}
          onLikeProfile={ws.handleLikeDatingProfile}
          onStartDirectChat={(target) => ws.handleStartDirectChat(target.uid, target.displayName)}
          onOpenProfileStudio={() => {
            ws.setProfileModalTab('profile');
            ws.setProfileModalOpen(true);
          }}
          onRequireLogin={() => void ws.handleGoogleSignIn()}
        />
      );

    case 'babylee':
      return (
        <BabyleeSubsite
          profiles={INITIAL_BABYLEE_PROFILES}
          currentUid={ws.authUser?.uid || null}
          detectedCity={ws.detectedCity}
          likedUids={ws.datingLikedUids}
          matchedUids={ws.matchedUids}
          onLikeProfile={ws.handleLikeDatingProfile}
          onStartDirectChat={(target) => ws.handleStartDirectChat(target.uid, target.displayName)}
          onOpenProfileStudio={() => {
            ws.setProfileModalTab('profile');
            ws.setProfileModalOpen(true);
          }}
          onRequireLogin={() => void ws.handleGoogleSignIn()}
        />
      );

    case 'news':
      return (
        <NewsSecuritySubsite
          detectedCity={ws.detectedCity}
          gpsCoords={ws.gpsCoords}
          onRequestGps={ws.handleRequestGps}
          onShareArticleToForum={(article: RssArticle) => {
            ws.setPrefillForumDraft({
              subsite: 'forum',
              category: 'סקופים וחדשות',
              title: article.title,
              body: `${article.summary}\n\nמקור: ${article.sourceName} — ${article.link}`,
            });
            ws.handleSelectHub('forum');
            ws.notify('הכתבה הועברה לפורום לפתיחת דיון');
          }}
        />
      );

    case 'stage':
      return (
        <StageSubsite
          posts={ws.curatedPosts}
          commentsByPost={ws.combinedCommentsMap}
          likedIds={ws.likedPostIds}
          favoriteIds={ws.favoritePostIds}
          currentUid={ws.authUser?.uid || null}
          currentUserProfile={ws.currentUserProfile}
          isAdmin={ws.isActualGlobalAdmin}
          activeCategory={ws.stageCategory}
          onSelectCategory={ws.setStageCategory}
          searchQuery={ws.searchQuery}
          deepLinkedPostId={ws.highlightedArticleId}
          onClearDeepLink={() => ws.setHighlightedArticleId(null)}
          onCreatePost={(payload) =>
            ws.createPortalPost({
              subsite: 'stage',
              category: payload.category,
              title: payload.title,
              body: payload.body,
              city: payload.city || ws.detectedCity,
              price: 0,
              imageUrl: payload.imageUrl || '',
              isAnonymous: payload.isAnonymous,
              pollOptions: [],
            })
          }
          onDeletePost={(post) => ws.handleDeletePost(post.id)}
          onLikePost={(post) => ws.handleReactPost(post)}
          onToggleFavorite={ws.handleToggleFavorite}
          onAddComment={(postId, body, isAnon) =>
            ws.handleAddComment(postId, body, Boolean(isAnon))
          }
          onDeleteComment={ws.handleDeleteComment}
          onSharePost={ws.handleSharePost}
          onShareToChat={(text) => {
            ws.handleOpenLiveChat();
            ws.notify(text.slice(0, 60));
          }}
          onMessageAuthor={(uid, displayName) => void ws.handleStartDirectChat(uid, displayName)}
          onPlaySpotifySoundtrack={(url, title) => ws.handlePlayMediaUrl(url, title)}
          onSelectContextTag={(tag) => {
            ws.setSearchQuery(tag);
            ws.handleSelectHub('forum');
          }}
          onBlockTag={ws.handleAddBlockedTag}
          onRequireLogin={() => void ws.handleGoogleSignIn()}
          onNotify={ws.notify}
        />
      );

    case 'schoolsux':
      return (
        <SchoolSuxSubsite
          posts={ws.curatedPosts}
          commentsByPost={ws.combinedCommentsMap}
          likedIds={ws.likedPostIds}
          favoriteIds={ws.favoritePostIds}
          currentUid={ws.authUser?.uid || null}
          isAdmin={ws.isActualGlobalAdmin}
          searchQuery={ws.searchQuery}
          onCreatePost={ws.createPortalPost}
          onDeletePost={ws.handleDeletePost}
          onLikePost={ws.handleLikePostById}
          onToggleFavorite={ws.handleToggleFavorite}
          onAddComment={ws.handleAddComment}
          onSharePost={ws.handleSharePost}
          onRequireLogin={() => void ws.handleGoogleSignIn()}
          onNotify={ws.notify}
        />
      );

    case 'hevre':
      return (
        <HevreSubsite
          posts={ws.curatedPosts}
          commentsByPost={ws.combinedCommentsMap}
          likedIds={ws.likedPostIds}
          currentUid={ws.authUser?.uid || null}
          isAdmin={ws.isActualGlobalAdmin}
          detectedCity={ws.detectedCity}
          searchQuery={ws.searchQuery}
          getPostStat={ws.getPostStat}
          onRecordView={ws.recordPostView}
          authorStatsSummary={ws.authorStatsSummary}
          onCreatePost={ws.createPortalPost}
          onDeletePost={ws.handleDeletePost}
          onLikePost={ws.handleLikePostById}
          onAddComment={ws.handleAddComment}
          onSharePost={ws.handleSharePost}
          onMessageMember={(uid, name, prompt) => void ws.handleStartDirectChat(uid, name, prompt)}
          onRequireLogin={() => void ws.handleGoogleSignIn()}
          onNotify={ws.notify}
        />
      );

    case 'mekusharim':
      return (
        <MekusharimSubsite
          posts={ws.curatedPosts}
          commentsByPost={ws.combinedCommentsMap}
          likedIds={ws.likedPostIds}
          currentUid={ws.authUser?.uid || null}
          isAdmin={ws.isActualGlobalAdmin}
          detectedCity={ws.detectedCity}
          searchQuery={ws.searchQuery}
          getPostStat={ws.getPostStat}
          onRecordView={ws.recordPostView}
          authorStatsSummary={ws.authorStatsSummary}
          onCreatePost={ws.createPortalPost}
          onDeletePost={ws.handleDeletePost}
          onLikePost={ws.handleLikePostById}
          onAddComment={ws.handleAddComment}
          onSharePost={ws.handleSharePost}
          onMessagePromoter={(uid, name, prompt) =>
            void ws.handleStartDirectChat(uid, name, prompt)
          }
          onRequireLogin={() => void ws.handleGoogleSignIn()}
          onNotify={ws.notify}
        />
      );

    case 'sector51':
      return (
        <Sector51Subsite
          posts={ws.curatedPosts}
          commentsByPost={ws.combinedCommentsMap}
          likedIds={ws.likedPostIds}
          currentUid={ws.authUser?.uid || null}
          isAdmin={ws.isActualGlobalAdmin}
          detectedCity={ws.detectedCity}
          searchQuery={ws.searchQuery}
          getPostStat={ws.getPostStat}
          onRecordView={ws.recordPostView}
          authorStatsSummary={ws.authorStatsSummary}
          onCreatePost={ws.createPortalPost}
          onDeletePost={ws.handleDeletePost}
          onLikePost={ws.handleLikePostById}
          onAddComment={ws.handleAddComment}
          onSharePost={ws.handleSharePost}
          onRequireLogin={() => void ws.handleGoogleSignIn()}
          onNotify={ws.notify}
          onStartRadarTopic={(title, body) => {
            ws.setComposerPrefill({ title, body, focusMode: 'default' });
            ws.setComposerOpen(true);
          }}
          onOpenChatRoom={ws.handleOpenLiveChat}
          onJoinVoiceHeadset={ws.handleJoinHeadsetAudio}
          onJoinVideoCall={ws.handleJoinRoomVideoCall}
        />
      );
  }
}
