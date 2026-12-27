import type { AuthUser, ContentTaskRow } from '../types';
import {
  AI_MODELS,
  buildQuotaHeaders,
  checkAndSelectModel,
  getAiQuotaSnapshot,
  recordAiUsage,
  type AiModelId,
} from '../lib/aiBudget';
import { buildCorsHeaders, errorResponse, jsonResponse, logError, logInfo, readJsonBody } from '../lib/http';

const VALID_FORMATS = new Set(['post', 'reel', 'poll', 'article', 'tags']);
const VALID_STATUSES = new Set(['todo', 'in_progress', 'review', 'done']);
const VALID_VERTICALS = new Set([
  'forum',
  'marketplace',
  'dating',
  'stage',
  'nightlife',
  'sector51',
  'news',
  'ask',
  'tips',
  'meme',
  'jobs',
  'partners',
  'proud',
  'girls',
  'schoolsux',
  'hevre',
  'mekusharim',
]);

interface PlannedTaskItem {
  title: string;
  vertical: string;
  format: 'post' | 'reel' | 'poll' | 'article' | 'tags';
  dueDate: string;
  brief: string;
}

interface PlanResponseSchema {
  campaignTitle: string;
  tasks: PlannedTaskItem[];
}

function sanitizeVertical(v: unknown): string {
  const s = typeof v === 'string' ? v.trim().toLowerCase() : 'forum';
  return VALID_VERTICALS.has(s) ? s : 'forum';
}

function sanitizeFormat(v: unknown): 'post' | 'reel' | 'poll' | 'article' | 'tags' {
  const s = typeof v === 'string' ? v.trim().toLowerCase() : 'post';
  return VALID_FORMATS.has(s) ? (s as PlannedTaskItem['format']) : 'post';
}

function defaultDueDate(offsetDays: number): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return d.toISOString().slice(0, 10);
}

function validateAndNormalizePlan(raw: unknown, fallbackCampaign: string, defaultVertical: string): PlanResponseSchema | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rawTasks = Array.isArray(obj.tasks) ? obj.tasks : [];
  if (rawTasks.length === 0) return null;

  const tasks: PlannedTaskItem[] = [];
  for (let i = 0; i < Math.min(rawTasks.length, 8); i += 1) {
    const item = rawTasks[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const title = typeof rec.title === 'string' ? rec.title.trim().slice(0, 140) : '';
    if (title.length < 3) continue;
    const brief = typeof rec.brief === 'string' ? rec.brief.trim().slice(0, 320) : 'טיוטת משימת קהילה בעברית';
    const rawDue = typeof rec.dueDate === 'string' ? rec.dueDate.trim() : '';
    const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDue) ? rawDue : defaultDueDate(i + 1);
    tasks.push({
      title,
      vertical: sanitizeVertical(rec.vertical || defaultVertical),
      format: sanitizeFormat(rec.format),
      dueDate,
      brief,
    });
  }
  if (tasks.length === 0) return null;

  const campaignTitle =
    typeof obj.campaignTitle === 'string' && obj.campaignTitle.trim().length >= 2
      ? obj.campaignTitle.trim().slice(0, 120)
      : fallbackCampaign;

  return { campaignTitle, tasks };
}

function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

function buildDeterministicFallbackPlan(goal: string, vertical: string, count: number): PlanResponseSchema {
  const cleanGoal = goal.trim().slice(0, 80) || 'קמפיין קהילה שבועי';
  const formats: PlannedTaskItem['format'][] = ['post', 'poll', 'reel', 'article', 'tags'];
  const templates = [
    {
      title: `פוסט פתיחת דיון: ${cleanGoal}`,
      brief: `פתיחת שיחה קהילתית קלילה בעברית סביב "${cleanGoal}" עם שאלה פתוחה לתגובות.`,
    },
    {
      title: `סקר קהילה מהיר בנושא ${cleanGoal}`,
      brief: 'סקר עם 3-4 אפשרויות ברורות שמניע הצבעות ושיתוף דעות מהשטח.',
    },
    {
      title: `תסריט רילס קצר (30 שנ׳): 3 טיפים על ${cleanGoal}`,
      brief: 'פתיחה חדה ב-3 שניות הראשונות, 3 נקודות פרקטיות וקריאה לתגובה.',
    },
    {
      title: `מדריך קצר ומעשי: ${cleanGoal}`,
      brief: 'סיכום מרוכז עם צעדים ברורים ותובנות מהקהילה הישראלית.',
    },
    {
      title: `תגיות וכותרות מומלצות לקידום ${cleanGoal}`,
      brief: 'רשימת 8 תגיות בעברית ו-3 הצעות לכותרת קליקבילית נקייה.',
    },
  ];
  const tasks: PlannedTaskItem[] = Array.from({ length: Math.max(2, Math.min(6, count)) }, (_, idx) => {
    const tpl = templates[idx % templates.length];
    return {
      title: tpl.title.slice(0, 140),
      vertical: sanitizeVertical(vertical),
      format: formats[idx % formats.length],
      dueDate: defaultDueDate(idx + 1),
      brief: tpl.brief,
    };
  });
  return { campaignTitle: cleanGoal, tasks };
}

function buildSystemPromptForFormat(format: string, vertical: string): string {
  const base = `אתה עורך תוכן מקצועי בעברית עבור פורטל הקהילות הישראלי chatfxp.com במתחם "${vertical}". כתוב בעברית טבעית, קצרה, ברורה ומכבדת ללא מלל מיותר.`;
  switch (format) {
    case 'reel':
      return `${base} כתוב תסריט רילס קצר של 30-45 שניות: הוק (3 שניות), 3 נקודות קצרות, וקריאה לפעולה לתגובות.`;
    case 'poll':
      return `${base} כתוב שאלת סקר חדה ועוד 4 אפשרויות הצבעה קצרות ומסקרנות + משפט פתיחה קצר.`;
    case 'article':
      return `${base} כתוב כתבת קהילה קצרה ומסודרת עם כותרת, פתיח קצר ו-3 סעיפים מרכזיים.`;
    case 'tags':
      return `${base} החזר 8 תגיות קצרות בעברית (עם #) ו-3 כותרות קצרות מומלצות בלבד.`;
    default:
      return `${base} כתוב פוסט קהילתי מעורר דיון (כותרת + גוף קצר + שאלה פתוחה לקהילה).`;
  }
}

async function runAiWithOptionalGateway(
  env: Env,
  model: keyof AiModels,
  inputs: Record<string, unknown>,
  gatewayOpts: { cacheTtl?: number; skipCache?: boolean },
): Promise<unknown> {
  const gwId = (env.AI_GATEWAY_ID || '').trim();
  if (gwId) {
    try {
      return await env.AI.run(model, inputs as never, { gateway: { id: gwId, ...gatewayOpts } });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!/gateway|2001|not found|unauthenticated|401|404/i.test(msg)) {
        throw err;
      }
    }
  }
  return env.AI.run(model, inputs as never);
}

export async function handleAdminAiRoutes(
  request: Request,
  url: URL,
  env: Env,
  adminUser: AuthUser,
): Promise<Response | null> {
  const path = url.pathname;
  const method = request.method;

  // 1. Live Free-Tier Quota Meter
  if (path === '/api/admin/ai/quota' && method === 'GET') {
    const quota = await getAiQuotaSnapshot(env, adminUser.id);
    return jsonResponse(request, env, { ok: true, user: adminUser, quota }, {
      headers: buildQuotaHeaders(quota),
    });
  }

  // 2. Shared 50-Editor Tasks CRUD (/api/admin/tasks)
  if (path === '/api/admin/tasks' && method === 'GET') {
    const status = url.searchParams.get('status');
    const vertical = url.searchParams.get('vertical');
    const clauses: string[] = [];
    const params: unknown[] = [];

    if (status && VALID_STATUSES.has(status)) {
      clauses.push('t.status = ?');
      params.push(status);
    }
    if (vertical && VALID_VERTICALS.has(vertical)) {
      clauses.push('t.vertical = ?');
      params.push(vertical);
    }
    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const stmt = env.DB.prepare(
      `SELECT t.*, u.display_name AS assignee_name
       FROM content_tasks t
       LEFT JOIN users u ON u.id = t.assignee_id
       ${whereSql}
       ORDER BY t.due_date ASC, t.created_at DESC
       LIMIT 100`,
    );
    const { results } = await (params.length > 0 ? stmt.bind(...params) : stmt).all<
      ContentTaskRow & { assignee_name?: string | null }
    >();
    return jsonResponse(request, env, { ok: true, tasks: results || [] });
  }

  if (path === '/api/admin/tasks' && method === 'POST') {
    const body = await readJsonBody<{
      campaignTitle?: string;
      title?: string;
      vertical?: string;
      format?: string;
      dueDate?: string;
      brief?: string;
      assigneeId?: string | null;
      status?: string;
      draftContent?: string;
    }>(request);
    if (!body || !body.title?.trim()) {
      return errorResponse(request, env, 'נדרשת כותרת למשימה.', 400);
    }
    const id = `task-${crypto.randomUUID().slice(0, 10)}`;
    const campaignTitle = (body.campaignTitle || 'קמפיין קהילה').trim().slice(0, 120);
    const title = body.title.trim().slice(0, 160);
    const vertical = sanitizeVertical(body.vertical);
    const format = sanitizeFormat(body.format);
    const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate || '') ? body.dueDate! : defaultDueDate(2);
    const brief = (body.brief || '').trim().slice(0, 500);
    const status = VALID_STATUSES.has(body.status || '') ? body.status! : 'todo';
    const draftContent = (body.draftContent || '').slice(0, 4000);
    const assigneeId = body.assigneeId || adminUser.id;

    await env.DB.prepare(
      `INSERT INTO content_tasks
        (id, campaign_title, title, vertical, format, due_date, brief, assignee_id, status, draft_content, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(id, campaignTitle, title, vertical, format, dueDate, brief, assigneeId, status, draftContent, adminUser.id)
      .run();

    const created = await env.DB.prepare('SELECT * FROM content_tasks WHERE id = ? LIMIT 1')
      .bind(id)
      .first<ContentTaskRow>();
    return jsonResponse(request, env, { ok: true, task: created }, { status: 201 });
  }

  const taskIdMatch = path.match(/^\/api\/admin\/tasks\/([a-zA-Z0-9_-]+)$/);
  if (taskIdMatch && method === 'PATCH') {
    const taskId = taskIdMatch[1];
    const body = await readJsonBody<{
      title?: string;
      status?: string;
      assigneeId?: string | null;
      dueDate?: string;
      brief?: string;
      draftContent?: string;
      vertical?: string;
      format?: string;
    }>(request);
    if (!body) return errorResponse(request, env, 'גוף בקשה לא תקין.', 400);

    const sets: string[] = ["updated_at = datetime('now')"];
    const params: unknown[] = [];

    if (typeof body.title === 'string' && body.title.trim()) {
      sets.push('title = ?');
      params.push(body.title.trim().slice(0, 160));
    }
    if (body.status && VALID_STATUSES.has(body.status)) {
      sets.push('status = ?');
      params.push(body.status);
    }
    if (body.assigneeId !== undefined) {
      sets.push('assignee_id = ?');
      params.push(body.assigneeId || null);
    }
    if (typeof body.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)) {
      sets.push('due_date = ?');
      params.push(body.dueDate);
    }
    if (typeof body.brief === 'string') {
      sets.push('brief = ?');
      params.push(body.brief.trim().slice(0, 500));
    }
    if (typeof body.draftContent === 'string') {
      sets.push('draft_content = ?');
      params.push(body.draftContent.slice(0, 5000));
    }
    if (body.vertical && VALID_VERTICALS.has(body.vertical)) {
      sets.push('vertical = ?');
      params.push(body.vertical);
    }
    if (body.format && VALID_FORMATS.has(body.format)) {
      sets.push('format = ?');
      params.push(body.format);
    }

    params.push(taskId);
    await env.DB.prepare(`UPDATE content_tasks SET ${sets.join(', ')} WHERE id = ?`).bind(...params).run();
    const updated = await env.DB.prepare('SELECT * FROM content_tasks WHERE id = ? LIMIT 1')
      .bind(taskId)
      .first<ContentTaskRow>();
    if (!updated) return errorResponse(request, env, 'המשימה לא נמצאה.', 404);
    return jsonResponse(request, env, { ok: true, task: updated });
  }

  if (taskIdMatch && method === 'DELETE') {
    const taskId = taskIdMatch[1];
    await env.DB.prepare('DELETE FROM content_tasks WHERE id = ?').bind(taskId).run();
    return jsonResponse(request, env, { ok: true, deletedId: taskId });
  }

  // 3. Structured JSON AI Task Planner (POST /api/admin/ai/plan)
  if (path === '/api/admin/ai/plan' && method === 'POST') {
    const body = await readJsonBody<{
      goal?: string;
      vertical?: string;
      taskCount?: number;
      mode?: 'fast' | 'quality';
      autoSave?: boolean;
      simulate429?: boolean;
    }>(request);

    const goal = (body?.goal || '').trim().slice(0, 280);
    if (goal.length < 3) {
      return errorResponse(request, env, 'נא להזין מטרת קמפיין או נושא לתכנון (לפחות 3 תווים).', 400);
    }
    const vertical = sanitizeVertical(body?.vertical);
    const taskCount = Math.max(2, Math.min(6, Number(body?.taskCount) || 4));
    const requestedModel: AiModelId = body?.mode === 'quality' ? AI_MODELS.quality : AI_MODELS.fast;
    const simulate429 = Boolean(body?.simulate429 || url.searchParams.get('simulate429') === '1');

    const budget = await checkAndSelectModel(env, adminUser.id, requestedModel, 480, simulate429);
    if (!budget.allowed) {
      return jsonResponse(
        request,
        env,
        {
          ok: false,
          error: budget.errorHe,
          fallbackHintHe: budget.fallbackHintHe,
          quota: budget.quota,
        },
        { status: budget.status || 429, headers: buildQuotaHeaders(budget.quota, budget.model) },
      );
    }

    let plan: PlanResponseSchema | null = null;
    let usedFallbackParser = false;

    const systemPrompt =
      'אתה מתכנן תוכן עורך ראשי בעברית עבור פורטל קהילות ישראלי (chatfxp.com). ' +
      'החזר JSON תקני בלבד ללא markdown וללא הסברים סביבו, במבנה המדויק: ' +
      '{"campaignTitle":"שם קצר לקמפיין","tasks":[{"title":"כותרת משימה בעברית","vertical":"forum|ask|nightlife|stage|sector51|news|tips|meme|partners|jobs|marketplace","format":"post|reel|poll|article|tags","dueDate":"YYYY-MM-DD","brief":"תיאור קצר ב-1-2 משפטים"}]}';
    const userPrompt = `צור תוכנית של ${taskCount} משימות תוכן בעברית למתחם "${vertical}" עבור המטרה: "${goal}". תאריך היום הוא ${new Date().toISOString().slice(0, 10)}.`;

    try {
      if (env.AI && typeof env.AI.run === 'function') {
        const aiResult = (await runAiWithOptionalGateway(
          env,
          budget.model as keyof AiModels,
          {
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            max_tokens: 480,
          },
          { cacheTtl: 1800 },
        )) as { response?: unknown };

        const rawText =
          typeof aiResult?.response === 'string'
            ? aiResult.response
            : aiResult?.response
              ? JSON.stringify(aiResult.response)
              : '';
        plan = validateAndNormalizePlan(extractJsonObject(rawText), goal, vertical);

        // One lightweight retry on parse failure using the fast model
        if (!plan && rawText) {
          const retryRes = (await runAiWithOptionalGateway(
            env,
            AI_MODELS.fast as keyof AiModels,
            {
              messages: [
                { role: 'system', content: 'Return ONLY valid raw JSON matching {"campaignTitle":string,"tasks":[{"title":string,"vertical":string,"format":"post"|"reel"|"poll"|"article"|"tags","dueDate":"YYYY-MM-DD","brief":string}]}.' },
                { role: 'user', content: `Fix into strict JSON:\n${rawText.slice(0, 1200)}` },
              ],
              max_tokens: 450,
            },
            { cacheTtl: 1800 },
          )) as { response?: unknown };
          const retryText = typeof retryRes?.response === 'string' ? retryRes.response : '';
          plan = validateAndNormalizePlan(extractJsonObject(retryText), goal, vertical);
        }
      }
    } catch (err) {
      logError('admin_ai_plan_inference_failed', err, { model: budget.model });
    }

    if (!plan) {
      usedFallbackParser = true;
      plan = buildDeterministicFallbackPlan(goal, vertical, taskCount);
    }

    const updatedQuota = await recordAiUsage(
      env,
      adminUser.id,
      budget.estimatedNeurons,
      budget.model === AI_MODELS.quality,
    );

    const savedTasks: ContentTaskRow[] = [];
    if (body?.autoSave !== false && plan.tasks.length > 0) {
      const nowIso = new Date().toISOString();
      const pendingRows: ContentTaskRow[] = plan.tasks.map((task) => ({
        id: `task-${crypto.randomUUID().slice(0, 10)}`,
        campaign_title: plan.campaignTitle,
        title: task.title,
        vertical: task.vertical,
        format: task.format,
        due_date: task.dueDate,
        brief: task.brief,
        assignee_id: adminUser.id,
        status: 'todo',
        draft_content: '',
        created_by: adminUser.id,
        created_at: nowIso,
        updated_at: nowIso,
      }));

      // 9 bound params per statement -> max 10 statements (90 params) per db.batch() chunk (D1 limit: 100 params)
      const CHUNK_SIZE = 10;
      for (let i = 0; i < pendingRows.length; i += CHUNK_SIZE) {
        const chunk = pendingRows.slice(i, i + CHUNK_SIZE);
        const stmts = chunk.map((row) =>
          env.DB.prepare(
            `INSERT INTO content_tasks
              (id, campaign_title, title, vertical, format, due_date, brief, assignee_id, status, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'todo', ?)`,
          ).bind(
            row.id,
            row.campaign_title,
            row.title,
            row.vertical,
            row.format,
            row.due_date,
            row.brief,
            row.assignee_id,
            row.created_by,
          ),
        );
        await env.DB.batch(stmts);
        savedTasks.push(...chunk);
      }
    }

    logInfo('admin_ai_plan_created', {
      userId: adminUser.id,
      model: budget.model,
      savedCount: savedTasks.length,
      usedFallbackParser,
    });

    return jsonResponse(
      request,
      env,
      {
        ok: true,
        modelUsed: budget.model,
        downgradedFromQuality: budget.downgradedFromQuality,
        usedFallbackParser,
        plan,
        savedTasks,
        quota: updatedQuota,
      },
      { headers: buildQuotaHeaders(updatedQuota, budget.model) },
    );
  }

  // 4. Streaming SSE Draft Generator (POST /api/admin/ai/generate)
  if (path === '/api/admin/ai/generate' && method === 'POST') {
    const body = await readJsonBody<{
      taskId?: string;
      title?: string;
      brief?: string;
      vertical?: string;
      format?: 'post' | 'reel' | 'poll' | 'article' | 'tags';
      maxTokens?: number;
      simulate429?: boolean;
    }>(request);

    const title = (body?.title || '').trim().slice(0, 180);
    const brief = (body?.brief || '').trim().slice(0, 500);
    if (!title && !brief) {
      return errorResponse(request, env, 'נא להזין כותרת או בריף ליצירת טיוטה.', 400);
    }

    const format = sanitizeFormat(body?.format);
    const vertical = sanitizeVertical(body?.vertical);
    // Strict token ceiling: <= 450 default, <= 700 max
    const requestedMaxTokens = Number(body?.maxTokens) || 420;
    const maxTokens = Math.max(80, Math.min(700, requestedMaxTokens));

    // Model discipline per AGENTS.md: llama-3.2-1b-instruct for tags; llama-3.1-8b-instruct-fp8-fast for drafts
    const requestedModel: AiModelId = format === 'tags' ? AI_MODELS.light : AI_MODELS.fast;
    const simulate429 = Boolean(body?.simulate429 || url.searchParams.get('simulate429') === '1');

    const budget = await checkAndSelectModel(env, adminUser.id, requestedModel, maxTokens, simulate429);
    if (!budget.allowed) {
      return jsonResponse(
        request,
        env,
        {
          ok: false,
          error: budget.errorHe,
          fallbackHintHe: budget.fallbackHintHe,
          quota: budget.quota,
        },
        { status: budget.status || 429, headers: buildQuotaHeaders(budget.quota, budget.model) },
      );
    }

    const updatedQuota = await recordAiUsage(env, adminUser.id, budget.estimatedNeurons, false);
    const systemPrompt = buildSystemPromptForFormat(format, vertical);
    const userPrompt = `כותרת המשימה: ${title || 'טיוטת תוכן'}\nבריף והנחיות: ${brief || 'כתוב טיוטה חדה וקצרה לקהילה בעברית.'}`;

    const headers = buildCorsHeaders(request, env);
    headers.set('Content-Type', 'text/event-stream; charset=utf-8');
    headers.set('Cache-Control', 'no-cache, no-transform');
    for (const [k, v] of Object.entries(buildQuotaHeaders(updatedQuota, budget.model))) {
      headers.set(k, v);
    }

    const encoder = new TextEncoder();
    const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
    const writer = writable.getWriter();

    const writeEvent = async (obj: unknown) => {
      await writer.write(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
    };

    const runStream = async () => {
      try {
        await writeEvent({ type: 'meta', model: budget.model, quota: updatedQuota });

        let streamedLive = false;
        if (env.AI && typeof env.AI.run === 'function') {
          try {
            const aiStream = await runAiWithOptionalGateway(
              env,
              budget.model as keyof AiModels,
              {
                messages: [
                  { role: 'system', content: systemPrompt },
                  { role: 'user', content: userPrompt },
                ],
                max_tokens: maxTokens,
                stream: true,
              },
              { skipCache: true },
            );

            if (aiStream instanceof ReadableStream) {
              streamedLive = true;
              const reader = aiStream.getReader();
              const decoder = new TextDecoder();
              let buffer = '';
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';
                for (const line of lines) {
                  const trimmed = line.trim();
                  if (!trimmed.startsWith('data:')) continue;
                  const payload = trimmed.slice(5).trim();
                  if (payload === '[DONE]') continue;
                  try {
                    const parsed = JSON.parse(payload) as { response?: string };
                    if (parsed.response) {
                      await writeEvent({ type: 'token', token: parsed.response });
                    }
                  } catch {
                    // ignore partial sse frames
                  }
                }
              }
            }
          } catch (err) {
            logError('admin_ai_stream_fallback', err, { model: budget.model });
          }
        }

        // Local/offline fallback stream so dev/browser testing works even without remote CF AI login
        if (!streamedLive) {
          const fallbackChunks =
            format === 'tags'
              ? [
                  `#chatfxp #${vertical} #קהילה_ישראלית #דיון_היום #טיפים #2026 #חדש #מומלץ\n\n`,
                  `כותרות מוצעות:\n`,
                  `1. ${title || 'הדיון החם של היום בקהילה'}\n`,
                  `2. מה כולם חושבים על ${title || 'הנושא הזה'}? בואו להצביע\n`,
                  `3. 3 דברים שחשוב לדעת עכשיו במתחם ${vertical}`,
                ]
              : [
                  `✨ **${title || 'טיוטת תוכן לקהילה'}**\n\n`,
                  `היי כולם! פותחים היום שיחה קצרה וממוקדת במתחם **${vertical}** `,
                  `בעקבות הבריף: ${brief || 'שיתוף חוויות, טיפים והמלצות אמיתיות מהקהילה'}.\n\n`,
                  `• נקודה 1: מה באמת עובד לכם הכי טוב ביום-יום?\n`,
                  `• נקודה 2: איזו טעות כדאי לחסוך מהחברים כאן?\n`,
                  `• נקודה 3: יש המלצה מנצחת שחייבים להכיר?\n\n`,
                  `כתבו בתגובות למטה — ההמלצות הכי טובות יינעצו לראש המתחם! 💬`,
                ];

          for (const chunk of fallbackChunks) {
            await writeEvent({ type: 'token', token: chunk });
            await new Promise((r) => setTimeout(r, 45));
          }
        }

        await writer.write(encoder.encode('data: [DONE]\n\n'));
      } catch (err) {
        logError('admin_ai_sse_writer_error', err);
      } finally {
        await writer.close().catch(() => {});
      }
    };

    void runStream();
    return new Response(readable, { status: 200, headers });
  }

  return null;
}
