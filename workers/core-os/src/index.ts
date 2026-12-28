import './types';
import type { AffiliateSlot, CoreOsOutboundEvent, CoreOsPersonaId } from './types';
import { UserWorldActor } from './actors/UserWorldActor';
import { DataAggregationWorkflow } from './workflows/DataAggregationWorkflow';
import { handlePartnerRedirect } from './lib/affiliates';
import { runGuardedLlm, sanitizeZeroTechHebrew } from './lib/aiGateway';
import { buildCorsHeaders, loadSiteCartridge, resolveSiteId, swrJson } from './lib/cartridge';
import {
  buildTimePayload,
  compileDailyDigest,
  getFlightsForCountry,
  getLatestDigest,
  getMarketsSnapshot,
  getMediaQueue,
  getNewsSnapshot,
  getWeatherSnapshot,
  refreshFlightsSnapshot,
  refreshMarketsSnapshot,
  refreshMediaQueue,
  refreshNewsAndPolls,
  refreshWeatherSnapshot,
} from './lib/dataAggregators';

export { UserWorldActor, DataAggregationWorkflow };

function resolveActorKey(request: Request, siteId: string, bodySessionId?: string, bodyUserId?: string): { actorName: string; userId: string } {
  const url = new URL(request.url);
  const rawUser =
    bodyUserId ||
    url.searchParams.get('userId') ||
    url.searchParams.get('profileId') ||
    request.headers.get('X-User-Id') ||
    bodySessionId ||
    url.searchParams.get('sessionId') ||
    request.headers.get('X-Session-Id') ||
    'guest';
  const cleanUser = String(rawUser).trim().slice(0, 80) || 'guest';
  return { actorName: `${siteId}:${cleanUser}`, userId: cleanUser };
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (request.method === 'OPTIONS') {
      const headers = buildCorsHeaders(request);
      headers.set('Access-Control-Max-Age', '86400');
      return new Response(null, { status: 204, headers });
    }

    const url = new URL(request.url);
    const path = url.pathname;
    const siteId = resolveSiteId(request, env);

    try {
      // ── 1. Partner 302 Redirect + Anonymous D1 Click Analytics (/go/:siteId/:offerId) ──
      const goMatch = path.match(/^\/go\/([^/]+)\/([^/]+)\/?$/);
      if (goMatch && request.method === 'GET') {
        return handlePartnerRedirect(
          request,
          env,
          ctx,
          decodeURIComponent(goMatch[1]),
          decodeURIComponent(goMatch[2]),
        );
      }

      // ── 2. Health & Multi-Country Site Cartridge Config ─────────────────────
      if (path === '/' || path === '/api/core/health') {
        return swrJson(
          request,
          {
            ok: true,
            service: 'chatfxp-core-os',
            siteId,
            ts: new Date().toISOString(),
            bindings: {
              durableObject: Boolean(env.USER_WORLD),
              workflow: Boolean(env.DATA_AGGREGATION_WORKFLOW),
              ai: Boolean(env.AI),
              d1: Boolean(env.DB),
              kv: {
                siteConfig: Boolean(env.SITE_CONFIG),
                snapshots: Boolean(env.SNAPSHOTS),
                affiliates: Boolean(env.AFFILIATES),
                microReactions: Boolean(env.MICRO_REACTIONS),
              },
              r2Audio: Boolean((env as unknown as { AUDIO_BUCKET?: R2Bucket }).AUDIO_BUCKET),
            },
          },
          { noStore: true },
        );
      }

      if (path === '/api/site/config' && request.method === 'GET') {
        const cartridge = await loadSiteCartridge(siteId, env);
        return swrJson(request, { ok: true, cartridge });
      }

      // ── 3. Autonomous Data & Tools Endpoints (SWR Cache-Control) ────────────
      if (path === '/api/tools/time' && request.method === 'GET') {
        const cartridge = await loadSiteCartridge(siteId, env);
        return swrJson(request, buildTimePayload(cartridge), { maxAge: 30, swr: 120 });
      }

      if (path === '/api/data/weather' && request.method === 'GET') {
        const snap = await getWeatherSnapshot(env, siteId);
        return swrJson(request, { ok: true, ...snap });
      }

      if (path === '/api/data/markets' && request.method === 'GET') {
        const snap = await getMarketsSnapshot(env, siteId);
        return swrJson(request, { ok: true, ...snap });
      }

      if (path === '/api/data/flights' && request.method === 'GET') {
        const data = await getFlightsForCountry(env, siteId, url.searchParams.get('country'));
        return swrJson(request, data);
      }

      if (path === '/api/data/news' && request.method === 'GET') {
        const [snap, pollsRes] = await Promise.all([
          getNewsSnapshot(env, siteId),
          env.DB.prepare(
            'SELECT id, group_id, question_he, option_a, option_b, votes_a, votes_b, source_url, created_at FROM micro_polls WHERE site_id = ? ORDER BY created_at DESC LIMIT 8',
          )
            .bind(siteId)
            .all(),
        ]);
        return swrJson(request, { ok: true, ...snap, polls: pollsRes.results || [] });
      }

      const pollVoteMatch = path.match(/^\/api\/data\/polls\/([^/]+)\/vote$/);
      if (pollVoteMatch && request.method === 'POST') {
        const pollId = decodeURIComponent(pollVoteMatch[1]);
        const body = (await request.json().catch(() => ({}))) as { choice?: 'a' | 'b' };
        if (body.choice !== 'a' && body.choice !== 'b') {
          return swrJson(request, { ok: false, error: 'choice must be "a" or "b"' }, { status: 400, noStore: true });
        }
        const col = body.choice === 'a' ? 'votes_a' : 'votes_b';
        await env.DB.prepare(`UPDATE micro_polls SET ${col} = ${col} + 1 WHERE id = ? AND site_id = ?`)
          .bind(pollId, siteId)
          .run();
        const updated = await env.DB.prepare('SELECT * FROM micro_polls WHERE id = ? LIMIT 1').bind(pollId).first();
        return swrJson(request, { ok: true, poll: updated }, { noStore: true });
      }

      if (path === '/api/media/queue' && request.method === 'GET') {
        const snap = await getMediaQueue(env, siteId);
        return swrJson(request, { ok: true, ...snap });
      }

      if (path.startsWith('/api/media/audio/') && request.method === 'GET') {
        const key = decodeURIComponent(path.slice('/api/media/audio/'.length));
        const bucket = (env as unknown as { AUDIO_BUCKET?: R2Bucket }).AUDIO_BUCKET;
        if (!bucket) {
          return swrJson(request, { ok: false, error: 'Audio cache bucket not enabled' }, { status: 404, noStore: true });
        }
        const obj = await bucket.get(key);
        if (!obj) {
          return swrJson(request, { ok: false, error: 'Audio clip not found' }, { status: 404, noStore: true });
        }
        const headers = buildCorsHeaders(request);
        headers.set('Content-Type', obj.httpMetadata?.contentType || 'audio/mpeg');
        headers.set('Cache-Control', 'public, max-age=2592000');
        return new Response(obj.body, { status: 200, headers });
      }

      if ((path === '/api/digest/latest' || path === '/api/ai/digest') && request.method === 'GET') {
        const digest = await getLatestDigest(env, siteId);
        const subsite = url.searchParams.get('subsite') || 'forum';
        return swrJson(request, { ok: true, subsite, source: 'worker', ...digest });
      }

      // ── 4. Guarded Hebrew Compose & Reply Helpers (matching aiWorkerClient.ts) ──
      if (path === '/api/ai/compose' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as {
          mode?: string;
          subsite?: string;
          title?: string;
          body?: string;
        };
        const { userId } = resolveActorKey(request, siteId);
        const prompt = `מצב: ${body.mode || 'starter'}, מתחם: ${body.subsite || 'forum'}, כותרת: ${body.title || ''}, טקסט: ${body.body || ''}`;
        const reply = await runGuardedLlm(
          env,
          `${siteId}:${userId}`,
          [
            {
              role: 'system',
              content:
                'עזור לנסח פוסט קהילתי קצר, חם וטבעי בעברית ל-chatfxp.com (2-3 משפטים, בלי מילים טכניות). החזר טקסט נקי בלבד.',
            },
            { role: 'user', content: prompt.slice(0, 400) },
          ],
          { maxTokens: 160, skipCache: true },
        );
        return swrJson(
          request,
          {
            ok: true,
            suggestionTitle: body.title || 'רעיון לדיון חדש בקהילה',
            suggestionBody: reply || 'מה הדעה שלכם על זה? אשמח לשמוע חוויות וטיפים מהניסיון שלכם.',
            source: reply ? 'worker' : 'local-fallback',
          },
          { noStore: true },
        );
      }

      if (path === '/api/ai/reply' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as { postTitle?: string; postBody?: string };
        const { userId } = resolveActorKey(request, siteId);
        const reply = await runGuardedLlm(
          env,
          `${siteId}:${userId}`,
          [
            {
              role: 'system',
              content:
                'הצע 3 תגובות קצרות וטבעיות בעברית לפוסט קהילתי, כל תגובה בשורה נפרדת ללא מספור וללא אזכור טכנולוגיה.',
            },
            { role: 'user', content: `${body.postTitle || ''} ${body.postBody || ''}`.slice(0, 350) },
          ],
          { maxTokens: 140, cacheTtl: 1800 },
        );
        const replies = reply
          ? reply
              .split('\n')
              .map((l) => sanitizeZeroTechHebrew(l.replace(/^[-•*\d.)\s]+/, '')))
              .filter((l) => l.length >= 4)
              .slice(0, 3)
          : [
              'נקודה מעולה! לגמרי מתחבר/ת לכיוון הזה.',
              'תודה על השיתוף — יש לי גם ניסיון דומה עם זה.',
              'מעניין מאוד, איך זה התפתח אצלך בהמשך?',
            ];
        return swrJson(request, { ok: true, replies, source: reply ? 'worker' : 'local-fallback' }, { noStore: true });
      }

      // ── 5. Shared Public Groups & Non-Friend Community Threads (D1) ─────────
      if (path === '/api/groups' && request.method === 'GET') {
        const slug = (url.searchParams.get('slug') || '').trim();
        const [groupsRes, threadsRes] = await Promise.all([
          env.DB.prepare('SELECT * FROM public_groups WHERE site_id = ? ORDER BY member_count DESC')
            .bind(siteId)
            .all(),
          slug
            ? env.DB.prepare(
                `SELECT t.* FROM community_threads t
                 JOIN public_groups g ON g.id = t.group_id
                 WHERE t.site_id = ? AND g.slug = ?
                 ORDER BY t.created_at DESC LIMIT 20`,
              )
                .bind(siteId, slug)
                .all()
            : env.DB.prepare(
                'SELECT * FROM community_threads WHERE site_id = ? ORDER BY created_at DESC LIMIT 20',
              )
                .bind(siteId)
                .all(),
        ]);
        return swrJson(request, {
          ok: true,
          siteId,
          groups: groupsRes.results || [],
          threads: (threadsRes.results || []).map((t: Record<string, unknown>) => ({
            ...t,
            replies: JSON.parse(String(t.replies_json || '[]')),
          })),
        });
      }

      const groupThreadMatch = path.match(/^\/api\/groups\/([^/]+)\/threads$/);
      if (groupThreadMatch && request.method === 'POST') {
        const groupId = decodeURIComponent(groupThreadMatch[1]);
        const body = (await request.json().catch(() => ({}))) as {
          authorName?: string;
          authorCity?: string;
          titleHe?: string;
          bodyHe?: string;
        };
        const titleHe = String(body.titleHe || '').trim().slice(0, 140);
        const bodyHe = String(body.bodyHe || '').trim().slice(0, 1200);
        if (!titleHe || !bodyHe) {
          return swrJson(request, { ok: false, error: 'נדרשת כותרת ותוכן לדיון.' }, { status: 400, noStore: true });
        }
        const id = `thr-${crypto.randomUUID().slice(0, 10)}`;
        await env.DB.prepare(
          `INSERT INTO community_threads (id, site_id, group_id, author_name, author_city, title_he, body_he)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
          .bind(
            id,
            siteId,
            groupId,
            String(body.authorName || 'חבר קהילה').slice(0, 40),
            String(body.authorCity || 'תל אביב').slice(0, 40),
            titleHe,
            bodyHe,
          )
          .run();
        return swrJson(request, { ok: true, id, groupId }, { status: 201, noStore: true });
      }

      // ── 6. Per-User World Actor (Durable Object: WebSocket + REST) ──────────
      if (path === '/api/core/ws') {
        const { actorName, userId } = resolveActorKey(request, siteId);
        const stub = env.USER_WORLD.getByName(actorName);
        const wsUrl = new URL(request.url);
        wsUrl.searchParams.set('siteId', siteId);
        wsUrl.searchParams.set('userId', userId);
        return stub.fetch(new Request(wsUrl.toString(), request));
      }

      if (path === '/api/core/event' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as
          | CoreOsOutboundEvent
          | { batch?: CoreOsOutboundEvent[] };
        const list = 'batch' in body && Array.isArray(body.batch) ? body.batch.slice(0, 10) : [body as CoreOsOutboundEvent];
        const first = list[0];
        if (!first || !first.type) {
          return swrJson(request, { ok: false, error: 'Invalid CoreOS event payload' }, { status: 400, noStore: true });
        }
        const { actorName, userId } = resolveActorKey(request, siteId, first.sessionId, first.userId);
        const stub = env.USER_WORLD.getByName(actorName);
        const allEvents = [];
        let stage = 1;
        for (const ev of list) {
          if (!ev?.type) continue;
          const res = await stub.ingestEvent(siteId, userId, ev, url.origin);
          if (Array.isArray(res?.events)) allEvents.push(...res.events);
          stage = res?.stage ?? stage;
        }
        const wsProto = url.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${wsProto}//${url.host}/api/core/ws?siteId=${encodeURIComponent(siteId)}&sessionId=${encodeURIComponent(first.sessionId || userId)}&userId=${encodeURIComponent(userId)}`;
        return swrJson(request, { ok: true, stage, events: allEvents, wsUrl }, { noStore: true });
      }

      if (path === '/api/core/events' && request.method === 'GET') {
        const since = Number(url.searchParams.get('since') || '0');
        const { actorName, userId } = resolveActorKey(request, siteId);
        const stub = env.USER_WORLD.getByName(actorName);
        const polled = await stub.pollEvents(siteId, userId, Number.isFinite(since) ? since : 0);
        const wsProto = url.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${wsProto}//${url.host}/api/core/ws?siteId=${encodeURIComponent(siteId)}&sessionId=${encodeURIComponent(url.searchParams.get('sessionId') || userId)}&userId=${encodeURIComponent(userId)}`;
        return swrJson(request, { ok: true, ...polled, wsUrl }, { noStore: true });
      }

      if (path === '/api/living-profile' && request.method === 'GET') {
        const { actorName, userId } = resolveActorKey(request, siteId);
        const stub = env.USER_WORLD.getByName(actorName);
        const data = await stub.getLivingProfile(siteId, userId);
        return swrJson(request, data, { noStore: true });
      }

      if (path === '/api/living-profile' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as {
          profileId?: string;
          text?: string;
          localHour?: number;
        };
        const { actorName, userId } = resolveActorKey(request, siteId, body.profileId, body.profileId);
        const stub = env.USER_WORLD.getByName(actorName);
        const data = await stub.ingestLivingMemory(
          siteId,
          userId,
          String(body.text || '').slice(0, 400),
          typeof body.localHour === 'number' ? body.localHour : 12,
        );
        return swrJson(request, data, { noStore: true });
      }

      if (path === '/api/social-state' && request.method === 'GET') {
        const { actorName, userId } = resolveActorKey(request, siteId);
        const stub = env.USER_WORLD.getByName(actorName);
        const data = await stub.getSocialState(siteId, userId);
        return swrJson(request, data, { noStore: true });
      }

      if ((path === '/api/social-state/accept' || path === '/api/social-state/defer') && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as {
          userId?: string;
          sessionId?: string;
          personaId?: CoreOsPersonaId;
        };
        const { actorName, userId } = resolveActorKey(request, siteId, body.sessionId, body.userId);
        const stub = env.USER_WORLD.getByName(actorName);
        const action = path.endsWith('/accept') ? 'accept' : 'defer';
        const data = await stub.updateSocialAction(siteId, userId, action, body.personaId || 'noa');
        return swrJson(request, data, { noStore: true });
      }

      if (path === '/api/affiliates/match' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as {
          profileId?: string;
          userId?: string;
          text?: string;
          country?: string;
          group?: string;
          slot?: AffiliateSlot;
        };
        const { actorName, userId } = resolveActorKey(request, siteId, body.profileId, body.userId || body.profileId);
        const stub = env.USER_WORLD.getByName(actorName);
        const data = await stub.matchAffiliateOffer(siteId, userId, url.origin, {
          text: body.text,
          country: body.country,
          group: body.group,
          slot: body.slot,
        });
        return swrJson(request, data, { noStore: true });
      }

      // ── 7. Guarded Manual Workflow Trigger ──────────────────────────────────
      if (path === '/api/workflows/trigger' && request.method === 'POST') {
        const secret = env.CLOUDFLARE_WORKER_SECRET || '';
        const auth = request.headers.get('Authorization') || '';
        const expected = `Bearer ${secret}`;
        const enc = new TextEncoder();
        const ab = enc.encode(auth);
        const bb = enc.encode(expected);
        const maxLen = Math.max(ab.length, bb.length);
        let diff = ab.length ^ bb.length;
        for (let i = 0; i < maxLen; i += 1) diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
        if ((env.ENV === 'production' || Boolean(secret)) && (!secret || diff !== 0)) {
          return swrJson(request, { ok: false, error: 'Unauthorized' }, { status: 401, noStore: true });
        }
        const body = (await request.json().catch(() => ({}))) as { edition?: 'refresh' | 'morning' | 'evening' | 'full' };
        const edition = body.edition || 'full';
        if (env.DATA_AGGREGATION_WORKFLOW) {
          const instance = await env.DATA_AGGREGATION_WORKFLOW.create({ params: { siteId, edition } });
          return swrJson(request, { ok: true, workflowId: instance.id, siteId, edition }, { noStore: true });
        }
        // Inline fallback when Workflow binding isn't attached
        await Promise.all([
          refreshWeatherSnapshot(env, siteId),
          refreshMarketsSnapshot(env, siteId),
          refreshFlightsSnapshot(env, siteId),
          refreshNewsAndPolls(env, siteId),
          refreshMediaQueue(env, siteId),
        ]);
        if (edition !== 'refresh') {
          await compileDailyDigest(env, siteId, edition === 'evening' ? 'evening' : 'morning');
        }
        return swrJson(request, { ok: true, mode: 'inline', siteId, edition }, { noStore: true });
      }

      return swrJson(request, { ok: false, error: `Unknown CoreOS route: ${path}` }, { status: 404, noStore: true });
    } catch (err) {
      console.error(JSON.stringify({ level: 'error', event: 'core_os_unhandled', path, error: String(err) }));
      return swrJson(request, { ok: false, error: 'שגיאה זמנית בשרת. נסה שוב בעוד רגע.' }, { status: 500, noStore: true });
    }
  },

  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    const siteId = env.DEFAULT_SITE_ID || 'chatfxp.com';
    const isDigestCron = controller.cron === '0 5,17 * * *';
    const utcHour = new Date(controller.scheduledTime || Date.now()).getUTCHours();
    const edition: 'refresh' | 'morning' | 'evening' = isDigestCron
      ? utcHour >= 12
        ? 'evening'
        : 'morning'
      : 'refresh';

    const run = async () => {
      if (env.DATA_AGGREGATION_WORKFLOW) {
        try {
          await env.DATA_AGGREGATION_WORKFLOW.create({ params: { siteId, edition } });
          return;
        } catch {
          // Fall back to direct execution if workflow engine is unavailable
        }
      }
      await Promise.all([
        refreshWeatherSnapshot(env, siteId),
        refreshMarketsSnapshot(env, siteId),
        refreshFlightsSnapshot(env, siteId),
        refreshNewsAndPolls(env, siteId),
        refreshMediaQueue(env, siteId),
      ]);
      if (edition === 'morning' || edition === 'evening') {
        await compileDailyDigest(env, siteId, edition);
      }
    };

    ctx.waitUntil(run());
  },
} satisfies ExportedHandler<Env>;
