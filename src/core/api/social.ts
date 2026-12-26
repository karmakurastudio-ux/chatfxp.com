import {
  sendApiMessage,
  syncApiFriendship,
  syncApiReaction,
} from '../../services/apiClient';
import { getJson, postJson } from './client';

export { sendApiMessage, syncApiFriendship, syncApiReaction };

export async function trackPostView(postId: string) {
  return postJson<{ ok: boolean; postId: string; country: string }>(
    `/api/posts/${encodeURIComponent(postId)}/view`,
    {},
    4000,
  );
}

export async function fetchPostViewStatsBatch(postIds: string[]) {
  if (postIds.length === 0) return { ok: true, status: 200, data: { ok: true, stats: {} } };
  const qs = encodeURIComponent(postIds.slice(0, 60).join(','));
  return getJson<{
    ok: boolean;
    stats: Record<
      string,
      { postId: string; totalViews: number; countries: Array<{ code: string; views: number; pct: number }> }
    >;
  }>(`/api/posts/stats?ids=${qs}`, 4500);
}
