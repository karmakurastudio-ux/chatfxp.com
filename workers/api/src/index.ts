import './types';
import { requireAdminUser } from './lib/auth';
import {
  getCachedFeedSnapshot,
  getCachedMarketsSnapshot,
  refreshFeedsCron,
  refreshMarketsCron,
} from './lib/feeds';
import { errorResponse, handleOptions, jsonResponse, logError, logInfo } from './lib/http';
import { handleAdminAiRoutes } from './routes/adminAi';
import { handleLocationContextRoute } from './routes/locationContext';
import { handleNightlifeRoutes } from './routes/nightlife';
import { handlePostViewRoutes } from './routes/postViews';
import { handleSocialAndAuthRoutes } from './routes/social';

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return handleOptions(request, env);
    }

    const url = new URL(request.url);
    const path = url.pathname;

    try {
      // Health check
      if (path === '/' || path === '/api/health') {
        return jsonResponse(request, env, {
          ok: true,
          service: 'chatfxp-api',
          env: env.ENV,
          freeTier: true,
          ts: new Date().toISOString(),
        });
      }

      // Unified geo-localized context (city/country accuracy, Open-Meteo 15m cache, dual holidays)
      const locationContextResponse = await handleLocationContextRoute(request, url, env, ctx);
      if (locationContextResponse) return locationContextResponse;

      // Public edge-cached data exchange proxy endpoints (5-min Cache API -> KV snapshot)
      if (path === '/api/feeds' && request.method === 'GET') {
        const region = url.searchParams.get('region') === 'global' ? 'global' : 'il';
        const snapshot = await getCachedFeedSnapshot(region, env, ctx);
        return jsonResponse(request, env, { ok: true, ...snapshot }, {
          cacheControl: 'public, max-age=300',
        });
      }

      if (path === '/api/markets' && request.method === 'GET') {
        const snapshot = await getCachedMarketsSnapshot(env, ctx);
        return jsonResponse(request, env, { ok: true, ...snapshot }, {
          cacheControl: 'public, max-age=300, stale-while-revalidate=1800',
        });
      }

      // Admin AI Task Planner, SSE Generator & Shared Kanban CRUD (Zero Trust Access + D1 role guard)
      if (path.startsWith('/api/admin/')) {
        const adminUser = await requireAdminUser(request, env);
        if (!adminUser) {
          return errorResponse(
            request,
            env,
            'גישה מוגבלת לעורכים ומנהלים מאומתים (Cloudflare Zero Trust / הרשאת עורך).',
            401,
          );
        }
        const adminResponse = await handleAdminAiRoutes(request, url, env, adminUser);
        if (adminResponse) return adminResponse;
        if (path === '/api/admin/partners/sync' && request.method === 'POST') {
          return jsonResponse(request, env, { ok: true, synced: true, by: adminUser.email, ts: new Date().toISOString() });
        }
        if (path === '/api/admin/audit-security' && request.method === 'POST') {
          return jsonResponse(request, env, {
            ok: true,
            env: env.ENV,
            zeroTrustEnabled: Boolean(env.ACCESS_TEAM_DOMAIN && env.ACCESS_AUD),
            devFallbackEnabled: (env.ENV as string) !== 'production',
            checkedBy: adminUser.email,
            ts: new Date().toISOString(),
          });
        }
        return errorResponse(request, env, `הנתיב ${path} לא נמצא.`, 404);
      }

      // Geo-aware Tonight & Nearby Nightlife feed
      const nightlifeResponse = await handleNightlifeRoutes(request, url, env, ctx);
      if (nightlifeResponse) return nightlifeResponse;

      // Per-post view tracking & country breakdown stats
      const postViewsResponse = await handlePostViewRoutes(request, url, env, ctx);
      if (postViewsResponse) return postViewsResponse;

      // Social, Auth, Search, Bootstrap & Calendar CRUD routes
      const socialResponse = await handleSocialAndAuthRoutes(request, url, env);
      if (socialResponse) return socialResponse;

      return errorResponse(request, env, `הנתיב ${path} לא נמצא.`, 404);
    } catch (err) {
      logError('worker_unhandled_error', err, { method: request.method, path });
      return errorResponse(request, env, 'שגיאת שרת פנימית. נסה שוב בעוד רגע.', 500);
    }
  },

  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    logInfo('cron_triggered', { cron: controller.cron, scheduledTime: controller.scheduledTime });
    if (controller.cron === '*/20 * * * *') {
      ctx.waitUntil(refreshFeedsCron(env));
    } else if (controller.cron === '*/30 * * * *') {
      ctx.waitUntil(refreshMarketsCron(env));
    } else {
      ctx.waitUntil(Promise.all([refreshFeedsCron(env), refreshMarketsCron(env)]));
    }
  },
} satisfies ExportedHandler<Env>;
