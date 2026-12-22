import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PortalPost, PostComment, SubsiteId } from '../types/portal';

export interface PortalNotification {
  id: string;
  postId: string;
  subsite: SubsiteId;
  postTitle: string;
  authorName: string;
  previewText: string;
  reason: 'reply-to-my-post' | 'reply-to-followed' | 'followed-topic' | 'like-on-my-post';
  createdAtMs: number;
  read: boolean;
}

interface FollowStoragePayload {
  followedPostIds: string[];
  followedTopics: string[];
  notifications: PortalNotification[];
  seenCounts: Record<string, number>;
}

const STORAGE_PREFIX = 'chatfxp-follow-notifs-v1:';

function loadFollowState(uid: string | null): FollowStoragePayload {
  if (typeof window === 'undefined') {
    return { followedPostIds: [], followedTopics: [], notifications: [], seenCounts: {} };
  }
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${uid || 'guest'}`);
    if (!raw) {
      return { followedPostIds: [], followedTopics: [], notifications: [], seenCounts: {} };
    }
    const parsed = JSON.parse(raw) as Partial<FollowStoragePayload>;
    return {
      followedPostIds: Array.isArray(parsed.followedPostIds)
        ? parsed.followedPostIds.filter((x): x is string => typeof x === 'string').slice(0, 100)
        : [],
      followedTopics: Array.isArray(parsed.followedTopics)
        ? parsed.followedTopics.filter((x): x is string => typeof x === 'string').slice(0, 40)
        : [],
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications.slice(0, 40)
        : [],
      seenCounts:
        parsed.seenCounts && typeof parsed.seenCounts === 'object' ? parsed.seenCounts : {},
    };
  } catch {
    return { followedPostIds: [], followedTopics: [], notifications: [], seenCounts: {} };
  }
}

export function useFollowNotifications(params: {
  uid: string | null;
  posts: PortalPost[];
  orchestratedComments: Record<string, PostComment[]>;
  subsiteCommentsMap: Record<string, PostComment[]>;
  onNotifyToast?: (msg: string) => void;
}) {
  const { uid, posts, orchestratedComments, subsiteCommentsMap, onNotifyToast } = params;

  const [followedPostIds, setFollowedPostIds] = useState<Set<string>>(() => {
    const loaded = loadFollowState(uid);
    return new Set(loaded.followedPostIds);
  });
  const [followedTopics, setFollowedTopics] = useState<Set<string>>(() => {
    const loaded = loadFollowState(uid);
    return new Set(loaded.followedTopics);
  });
  const [notifications, setNotifications] = useState<PortalNotification[]>(() => {
    const loaded = loadFollowState(uid);
    return loaded.notifications;
  });

  const seenCountsRef = useRef<Record<string, number>>(loadFollowState(uid).seenCounts);
  const lastUidRef = useRef<string | null>(uid);
  const toastRef = useRef(onNotifyToast);
  toastRef.current = onNotifyToast;

  // Reload state when active user changes
  useEffect(() => {
    if (lastUidRef.current === uid) return;
    lastUidRef.current = uid;
    const loaded = loadFollowState(uid);
    setFollowedPostIds(new Set(loaded.followedPostIds));
    setFollowedTopics(new Set(loaded.followedTopics));
    setNotifications(loaded.notifications);
    seenCountsRef.current = loaded.seenCounts;
  }, [uid]);

  // Persist to localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const payload: FollowStoragePayload = {
        followedPostIds: Array.from(followedPostIds).slice(0, 100),
        followedTopics: Array.from(followedTopics).slice(0, 40),
        notifications: notifications.slice(0, 40),
        seenCounts: seenCountsRef.current,
      };
      window.localStorage.setItem(`${STORAGE_PREFIX}${uid || 'guest'}`, JSON.stringify(payload));
    } catch {
      // ignore quota error
    }
  }, [uid, followedPostIds, followedTopics, notifications]);

  // Seed default followed post on first visit so user immediately experiences live red-dot replies
  const seededDefaultFollowRef = useRef(false);
  useEffect(() => {
    if (seededDefaultFollowRef.current || posts.length === 0) return;
    seededDefaultFollowRef.current = true;
    const firstHot = posts[0];
    if (!firstHot) return;

    setFollowedPostIds((prev) => {
      if (prev.size > 0) return prev;
      const next = new Set<string>([firstHot.id]);
      // Initialize baseline count so only fresh replies after load or first unread reply alert
      const baseCount =
        (firstHot.commentsCount || 0) +
        (orchestratedComments[firstHot.id]?.length || 0) +
        (subsiteCommentsMap[firstHot.id]?.length || 0);
      seenCountsRef.current[firstHot.id] = Math.max(0, baseCount);
      return next;
    });
  }, [posts, orchestratedComments, subsiteCommentsMap]);

  // Detect live new replies on authored posts, followed posts, or followed topics
  useEffect(() => {
    if (posts.length === 0) return;
    const newAlerts: PortalNotification[] = [];

    for (const post of posts) {
      const isMine = Boolean(uid && post.authorId === uid);
      const isFollowedPost = followedPostIds.has(post.id);
      const isFollowedTopic = followedTopics.has(post.category) || followedTopics.has(post.subsite);
      if (!isMine && !isFollowedPost && !isFollowedTopic) continue;

      const orchList = orchestratedComments[post.id] || [];
      const subList = subsiteCommentsMap[post.id] || [];
      const totalCount = (post.commentsCount || 0) + orchList.length + subList.length;
      const prevSeen = seenCountsRef.current[post.id];

      if (prevSeen === undefined) {
        seenCountsRef.current[post.id] = totalCount;
        continue;
      }

      if (totalCount > prevSeen) {
        seenCountsRef.current[post.id] = totalCount;
        const latestComment = subList[subList.length - 1] || orchList[orchList.length - 1];
        // Don't self-notify on own comment
        if (latestComment && uid && latestComment.authorId === uid) continue;

        newAlerts.push({
          id: `notif-${post.id}-${totalCount}`,
          postId: post.id,
          subsite: post.subsite,
          postTitle: post.title,
          authorName: latestComment?.authorName || 'חבר קהילה',
          previewText:
            latestComment?.body?.slice(0, 88) ||
            `תגובה חדשה נוספה לדיון "${post.title.slice(0, 40)}"`,
          reason: isMine
            ? 'reply-to-my-post'
            : isFollowedPost
              ? 'reply-to-followed'
              : 'followed-topic',
          createdAtMs: Date.now(),
          read: false,
        });
      }
    }

    if (newAlerts.length > 0) {
      setNotifications((prev) => {
        const existingIds = new Set(prev.map((n) => n.id));
        const fresh = newAlerts.filter((a) => !existingIds.has(a.id));
        if (fresh.length === 0) return prev;
        return [...fresh, ...prev].slice(0, 35);
      });
    }
  }, [posts, uid, followedPostIds, followedTopics, orchestratedComments, subsiteCommentsMap]);

  const toggleFollowPost = useCallback(
    (post: PortalPost) => {
      setFollowedPostIds((prev) => {
        const next = new Set(prev);
        if (next.has(post.id)) {
          next.delete(post.id);
          toastRef.current?.('הוסר מעקב מהדיון');
        } else {
          next.add(post.id);
          const count =
            (post.commentsCount || 0) +
            (orchestratedComments[post.id]?.length || 0) +
            (subsiteCommentsMap[post.id]?.length || 0);
          seenCountsRef.current[post.id] = count;
          toastRef.current?.('עוקב אחרי הדיון — תקבל נקודה אדומה בכל תגובה חדשה!');
        }
        return next;
      });
    },
    [orchestratedComments, subsiteCommentsMap],
  );

  const toggleFollowTopic = useCallback((topic: string) => {
    const clean = topic.trim();
    if (!clean) return;
    setFollowedTopics((prev) => {
      const next = new Set(prev);
      if (next.has(clean)) {
        next.delete(clean);
        toastRef.current?.(`הוסר מעקב מהנושא "${clean}"`);
      } else {
        next.add(clean);
        toastRef.current?.(`עוקב אחרי "${clean}" — תקבל התראה על תגובות חדשות`);
      }
      return next;
    });
  }, []);

  const followPostSilently = useCallback((postId: string, currentCount = 0) => {
    setFollowedPostIds((prev) => {
      if (prev.has(postId)) return prev;
      const next = new Set(prev);
      next.add(postId);
      seenCountsRef.current[postId] = currentCount;
      return next;
    });
  }, []);

  const markRead = useCallback((notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n)),
    );
  }, []);

  const markPostNotificationsRead = useCallback((postId: string) => {
    setNotifications((prev) => {
      let changed = false;
      const next = prev.map((n) => {
        if (n.postId === postId && !n.read) {
          changed = true;
          return { ...n, read: true };
        }
        return n;
      });
      return changed ? next : prev;
    });
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const unreadCount = useMemo(
    () => notifications.reduce((acc, n) => acc + (n.read ? 0 : 1), 0),
    [notifications],
  );

  const unreadBySubsite = useMemo(() => {
    const map: Partial<Record<SubsiteId, number>> = {};
    for (const n of notifications) {
      if (!n.read) {
        map[n.subsite] = (map[n.subsite] || 0) + 1;
      }
    }
    return map;
  }, [notifications]);

  return {
    followedPostIds,
    followedTopics,
    notifications,
    unreadCount,
    unreadBySubsite,
    toggleFollowPost,
    toggleFollowTopic,
    followPostSilently,
    markRead,
    markPostNotificationsRead,
    markAllRead,
  };
}
