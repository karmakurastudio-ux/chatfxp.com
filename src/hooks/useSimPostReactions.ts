import { useCallback, useEffect, useRef, useState } from 'react';
import type { PortalNotification } from './useFollowNotifications';
import type { PortalPost, PostComment, SubsiteId } from '../types/portal';
import {
  buildFollowUpThreadCommentAndNotif,
  buildReactionWaveForPost,
  buildSingleReactionForPost,
  findProfileByDisplayName,
  loadSimCommentsByPost,
  loadSimLikesDelta,
  loadSimNotifications,
  loadSimReactedPostIds,
  saveSimCommentsByPost,
  saveSimLikesDelta,
  saveSimNotifications,
  saveSimReactedPostIds,
} from '../utils/simReactionsEngine';
import { findSimulatedProfile, isSimulatedProfileUid } from '../utils/simSocialEngine';

/**
 * Extracted hook managing the in-house 50-profile post reactions engine:
 * - Organic likes, contextual Hebrew comments, and notifications
 * - Staggered reaction waves on newly published posts
 * - Deeper threaded follow-up replies whenever the user responds to a profile's comment
 */
export function useSimPostReactions(params: {
  enabled: boolean;
  basePosts: PortalPost[];
  currentUid: string | null;
  currentDisplayName: string;
  currentAvatarUrl: string;
  notify: (msg: string) => void;
}) {
  const { enabled, basePosts, currentUid, currentDisplayName, currentAvatarUrl, notify } = params;

  const [simLikesDelta, setSimLikesDelta] = useState<Record<string, number>>(loadSimLikesDelta);
  const [simCommentsByPost, setSimCommentsByPost] =
    useState<Record<string, PostComment[]>>(loadSimCommentsByPost);
  const [simNotifications, setSimNotifications] =
    useState<PortalNotification[]>(loadSimNotifications);
  const reactionTimersRef = useRef<number[]>([]);
  const welcomeSeededRef = useRef(false);

  useEffect(() => {
    const timers = reactionTimersRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  // Seed one gentle welcome reaction wave on first visit so Inbox feels immediately alive
  useEffect(() => {
    if (welcomeSeededRef.current || !enabled || basePosts.length === 0) return;
    welcomeSeededRef.current = true;
    const reacted = loadSimReactedPostIds();
    const target =
      (currentUid ? basePosts.find((p) => p.authorId === currentUid) : undefined) || basePosts[0];
    if (!target || reacted.has(target.id)) return;
    if (simNotifications.length > 0) return;

    const wave = buildReactionWaveForPost(target, 2, 1);
    reacted.add(target.id);
    saveSimReactedPostIds(reacted);

    setSimLikesDelta((prev) => {
      const next = { ...prev, [target.id]: (prev[target.id] || 0) + wave.addedLikes };
      saveSimLikesDelta(next);
      return next;
    });
    if (wave.comments.length > 0) {
      setSimCommentsByPost((prev) => {
        const next = { ...prev, [target.id]: [...(prev[target.id] || []), ...wave.comments] };
        saveSimCommentsByPost(next);
        return next;
      });
    }
    setSimNotifications((prev) => {
      const next = [...wave.notifications, ...prev].slice(0, 60);
      saveSimNotifications(next);
      return next;
    });
  }, [enabled, basePosts, currentUid, simNotifications.length]);

  const scheduleAutoReactionsForNewPost = useCallback(
    (post: PortalPost) => {
      if (!enabled) return;
      const usedUids = new Set<string>();
      const steps: Array<{ delayMs: number; kind: 'like' | 'comment'; seedOffset: number }> = [
        { delayMs: 1800, kind: 'like', seedOffset: 3 },
        { delayMs: 3900, kind: 'comment', seedOffset: 11 },
        { delayMs: 6800, kind: 'comment', seedOffset: 23 },
      ];
      steps.forEach((step) => {
        const timer = window.setTimeout(() => {
          const rx = buildSingleReactionForPost(
            post,
            step.kind,
            Math.floor(Date.now() / 1000) + step.seedOffset,
            usedUids,
          );
          usedUids.add(rx.profile.uid);
          setSimLikesDelta((prev) => {
            const next = { ...prev, [post.id]: (prev[post.id] || 0) + rx.addedLikes };
            saveSimLikesDelta(next);
            return next;
          });
          if (rx.comment) {
            const newComment = rx.comment;
            setSimCommentsByPost((prev) => {
              const next = { ...prev, [post.id]: [...(prev[post.id] || []), newComment] };
              saveSimCommentsByPost(next);
              return next;
            });
          }
          setSimNotifications((prev) => {
            const next = [rx.notification, ...prev].slice(0, 60);
            saveSimNotifications(next);
            return next;
          });
          if (step.kind === 'comment') {
            notify(`${rx.profile.displayName.split(' ')[0]} הגיב/ה על הפוסט שלך 💬`);
          } else {
            notify(`${rx.profile.displayName.split(' ')[0]} אהב/ה את הפוסט שלך ❤️`);
          }
        }, step.delayMs);
        reactionTimersRef.current.push(timer);
      });
    },
    [enabled, notify],
  );

  /**
   * Schedules a natural follow-up reply inside a post thread whenever the user replies
   * to a simulated profile's comment (either directly on the post or inline from Inbox).
   */
  const scheduleThreadFollowUpReply = useCallback(
    (paramsIn: {
      postId: string;
      postTitle: string;
      subsite: SubsiteId;
      targetAuthorUid?: string;
      targetAuthorName?: string;
      userReplyText: string;
    }) => {
      if (!enabled) return;
      const profile =
        (paramsIn.targetAuthorUid && isSimulatedProfileUid(paramsIn.targetAuthorUid)
          ? findSimulatedProfile(paramsIn.targetAuthorUid)
          : undefined) || findProfileByDisplayName(paramsIn.targetAuthorName);
      if (!profile) return;

      const userFirstName = (currentDisplayName || 'אני').split(' ')[0];
      const delayMs = 2000 + Math.floor(Math.random() * 1400);
      const timer = window.setTimeout(() => {
        const { comment, notification } = buildFollowUpThreadCommentAndNotif({
          profile,
          postId: paramsIn.postId,
          postTitle: paramsIn.postTitle,
          subsite: paramsIn.subsite,
          userReplyText: paramsIn.userReplyText,
          userFirstName,
        });
        setSimCommentsByPost((prev) => {
          const next = { ...prev, [paramsIn.postId]: [...(prev[paramsIn.postId] || []), comment] };
          saveSimCommentsByPost(next);
          return next;
        });
        setSimNotifications((prev) => {
          const next = [notification, ...prev].slice(0, 60);
          saveSimNotifications(next);
          return next;
        });
        notify(`${profile.displayName.split(' ')[0]} השיב/ה לתגובה שלך בדיון 💬`);
      }, delayMs);
      reactionTimersRef.current.push(timer);
    },
    [enabled, currentDisplayName, notify],
  );

  const addLocalReplyFromInbox = useCallback(
    (notif: PortalNotification, text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const replyComment: PostComment = {
        id: `local-inbox-${Date.now()}`,
        postId: notif.postId,
        authorId: currentUid || 'guest-local-user',
        authorName: currentDisplayName || 'אני',
        authorAvatar: currentAvatarUrl || '',
        body: clean,
        isAnonymous: false,
        createdAt: new Date().toISOString(),
      };
      setSimCommentsByPost((prev) => {
        const next = {
          ...prev,
          [notif.postId]: [...(prev[notif.postId] || []), replyComment],
        };
        saveSimCommentsByPost(next);
        return next;
      });
      notify('התגובה פורסמה ישירות מהתיבה! ✨');
      scheduleThreadFollowUpReply({
        postId: notif.postId,
        postTitle: notif.postTitle,
        subsite: notif.subsite,
        targetAuthorName: notif.authorName,
        userReplyText: clean,
      });
    },
    [currentUid, currentDisplayName, currentAvatarUrl, notify, scheduleThreadFollowUpReply],
  );

  const markSimNotifRead = useCallback((notifId: string) => {
    setSimNotifications((prev) => {
      let changed = false;
      const next = prev.map((n) => {
        if (n.id === notifId && !n.read) {
          changed = true;
          return { ...n, read: true };
        }
        return n;
      });
      if (changed) saveSimNotifications(next);
      return changed ? next : prev;
    });
  }, []);

  const markAllSimNotifsRead = useCallback(() => {
    setSimNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      saveSimNotifications(next);
      return next;
    });
  }, []);

  return {
    simLikesDelta,
    simCommentsByPost,
    simNotifications,
    scheduleAutoReactionsForNewPost,
    scheduleThreadFollowUpReply,
    addLocalReplyFromInbox,
    markSimNotifRead,
    markAllSimNotifsRead,
  };
}
