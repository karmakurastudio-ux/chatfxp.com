import './types';
import { getSessionUser, requireAdminUser } from './lib/auth';
import {
  AI_MODELS,
  calculateExactNeurons,
  estimateTokensFromText,
  getAiQuotaSnapshot,
  recordAiUsage,
} from './lib/aiBudget';
import {
  getCachedFeedSnapshot,
  getCachedMarketsSnapshot,
  refreshFeedsCron,
  refreshMarketsCron,
} from './lib/feeds';
import { errorResponse, handleOptions, jsonResponse, logError, logInfo, readJsonBody } from './lib/http';
import { handleAdminAiRoutes } from './routes/adminAi';
import { handleCompanionRoutes } from './routes/companions';
import { handleGrowthRoutes } from './routes/growth';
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

      // Authenticated & rate-limited Cloudflare AI endpoint (Firebase RS256 Bearer or HMAC session)
      if (path === '/api/cloudflare/ai' && request.method === 'POST') {
        const user = await getSessionUser(request, env);
        if (!user) {
          return errorResponse(request, env, 'נדרשת התחברות מאומתת לשימוש ב-Cloudflare AI.', 401);
        }
        try {
          const rl = await env.USER_LIMITER.limit({ key: `cf_ai:${user.id}` });
          if (!rl.success) {
            return errorResponse(request, env, 'חרגת ממגבלת הבקשות לדקה. נסה שוב בעוד דקה.', 429);
          }
        } catch {
          // Non-fatal in local dev
        }
        if (!env.AI) {
          return errorResponse(request, env, 'Missing AI binding', 500);
        }

        const started = Date.now();
        const body = (await readJsonBody<{ prompt?: string; mode?: string }>(request)) || {};
        const model = AI_MODELS.fast;
        const prompt = String(body.prompt || 'תגובה מצחיקה לקהילה בעברית').trim().slice(0, 240);
        const maxTokens = body.mode === 'ping' ? 40 : 120;

        const quota = await getAiQuotaSnapshot(env, user.id);
        let reply = 'מחובר ישירות ל-Workers AI';
        if (quota.globalRemaining >= 5) {
          const aiRes = (await env.AI.run(model, {
            messages: [{ role: 'user', content: prompt }],
            max_tokens: maxTokens,
          })) as { response?: string; usage?: { prompt_tokens?: number; completion_tokens?: number } };
          reply = String(aiRes?.response || '').trim() || reply;
          const inTok = aiRes?.usage?.prompt_tokens ?? estimateTokensFromText(prompt);
          const outTok = aiRes?.usage?.completion_tokens ?? estimateTokensFromText(reply);
          const neurons = calculateExactNeurons(model, inTok, outTok);
          ctx.waitUntil(recordAiUsage(env, user.id, neurons, false));
        }

        const qs = new URLSearchParams({
          t: prompt.slice(0, 24),
          c: reply.slice(0, 42),
          e: '⚡',
          th: 'cyber',
          tag: 'CF AI',
        });
        const cardUrl = `/api/gifs/card?${qs.toString()}`;
        return jsonResponse(request, env, {
          ok: true,
          connected: true,
          model,
          latencyMs: Date.now() - started,
          reply,
          gifCard: {
            id: `cf-ai-${Date.now()}`,
            title: reply,
            previewUrl: cardUrl,
            gifUrl: cardUrl,
            source: 'cloudflare-ai',
          },
        });
      }

      // Unified geo-localized context (city/country accuracy, Open-Meteo 15m cache, dual holidays)
      const locationContextResponse = await handleLocationContextRoute(request, url, env, ctx);
      if (locationContextResponse) return locationContextResponse;

      // Growth funnel, invites attribution & weekly digest routes
      const growthResponse = await handleGrowthRoutes(request, url, env);
      if (growthResponse) return growthResponse;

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
          if (adminUser.role !== 'admin') {
            return errorResponse(request, env, 'פעולה זו זמינה למנהלי מערכת (Admin) בלבד.', 403);
          }
          return jsonResponse(request, env, { ok: true, synced: true, by: adminUser.email, ts: new Date().toISOString() });
        }
        if (path === '/api/admin/audit-security' && request.method === 'POST') {
          if (adminUser.role !== 'admin') {
            return errorResponse(request, env, 'בדיקת אבטחה זמינה למנהלי מערכת (Admin) בלבד.', 403);
          }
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

      // Companion pet registry, validation, XP/level-up & state persistence routes
      const companionResponse = await handleCompanionRoutes(request, url, env);
      if (companionResponse) return companionResponse;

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
