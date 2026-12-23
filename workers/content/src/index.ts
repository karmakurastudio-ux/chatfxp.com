interface ContentEnv extends Env {
  CLOUDFLARE_WORKER_SECRET?: string;
}

interface AiFeedPost {
  id: string;
  subsite: string;
  category: string;
  title: string;
  body: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  author_type: 'ai_worker';
  source: 'ai_worker_cron';
  city: string;
  tags: string[];
  price: number;
  imageUrl: string;
  isAnonymous: boolean;
  pollOptions: string[];
  likesCount: number;
  commentsCount: number;
  isPublic: true;
  createdAt: string;
}

const GLOBAL_DAILY_NEURON_LIMIT = 8500;
const KV_FEED_KEY = 'content:ai_workers_feed';

const PERSONA_TEMPLATES = [
  { authorId: 'sim-u01', authorName: 'תמר גולן', subsite: 'proud', category: 'אירועי גאווה ומסיבות', city: 'תל אביב-יפו', tags: ['גאווה', 'תל אביב', 'מפגש קהילה'], title: 'ערב פתוח ומוזיקה חיה בגן מאיר — מי מצטרף/ת מהפורטל?', body: 'מתארגנת קבוצה חמה של חברי chatfxp לשבת אחה״צ עם קפה קר והיכרות רגועה. כתבו בתגובות אם אתם בעניין!' },
  { authorId: 'sim-u02', authorName: 'עידו ברק', subsite: 'forum', category: 'טכנולוגיה וגיימינג', city: 'רמת גן', tags: ['NVDA ו-AI', 'גיימינג', 'הייטק'], title: 'בדיקת ביצועים אמיתית: שדרוג כרטיס מסך עכשיו או לחכות?', body: 'הרצתי השוואה על מחירים בארץ מול חו״ל. למי שמשחק ב-1440p — מה הסטאפ הכי משתלם שמצאתם?' },
  { authorId: 'sim-u03', authorName: 'נועה לוי', subsite: 'partners', category: 'תאילנד והמזרח', city: 'חיפה', tags: ['טיסות לתאילנד', 'נוודות דיגיטלית', 'קופנגן'], title: 'מחפשת שותפים ל-3 שבועות צ׳אנג מאי + קופנגן בחודש הבא', body: 'משלבת עבודה מרחוק בבקרים וטיולי חופים אחה״צ. מי שכבר שם או סוגר טיסה — דברו איתי!' },
  { authorId: 'sim-u04', authorName: 'אורי מזרחי', subsite: 'nightlife', category: 'ישראל · תל אביב והמרכז', city: 'תל אביב-יפו', tags: ['הופעות הקיץ', 'חיי לילה', 'אפרו-האוס'], title: 'המלצה על גג עם סט שקיעה ורחבה פתוחה בחמישי בערב', body: 'מצאנו מקום עם סאונד נקי ובלי תור מטורף. מי מצטרף לחבר׳ה מהקהילה ב-22:00?' },
  { authorId: 'sim-u05', authorName: 'שירה כהן', subsite: 'jobs', category: 'משרה · חיילים וצעירים 18-21', city: 'ירושלים', tags: ['עבודה', 'חיילים משוחררים', 'ירושלים'], title: '[מגייס] צוות תוכן ותמיכה דיגיטלית היברידי — שכר שקוף וגמיש', body: 'מתאים לסטודנטים ומשוחררים טריים, הכשרה מלאה ו-3–4 משמרות גמישות בשבוע.' },
  { authorId: 'sim-u06', authorName: 'דניאל אשכנזי', subsite: 'sector51', category: 'רכב חשמלי EV וטעינה', city: 'הרצליה', tags: ['רכב חשמלי EV', 'חדשות אחרונות', 'אנרגיה'], title: 'מפת עמדות טעינה מהירות בדרך לאילת — עדכון שטח מהסופ״ש', body: 'ירדתי דרומה עם עצירה אחת של 18 דקות בערבה. הנה העמדות שעבדו בקצב מלא.' },
] as const;

function hasValidHebrew(value: string): boolean {
  return /[\u0590-\u05FF]{2,}/.test(value);
}

function getUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

async function getGlobalUsedNeurons(env: ContentEnv): Promise<number> {
  try {
    const row = await env.DB.prepare(
      'SELECT COALESCE(SUM(est_neurons), 0) AS total FROM ai_usage_daily WHERE usage_date = ?',
    )
      .bind(getUtcDateKey())
      .first<{ total: number }>();
    return Number(row?.total ?? 0);
  } catch {
    return 0;
  }
}

async function recordSystemUsage(env: ContentEnv, neurons: number): Promise<void> {
  try {
    await env.DB.prepare(
      `INSERT INTO ai_usage_daily (usage_date, user_id, requests_count, est_neurons, heavy_calls_count)
       VALUES (?, 'system-cron', 1, ?, 0)
       ON CONFLICT(usage_date, user_id) DO UPDATE SET
         requests_count = requests_count + 1,
         est_neurons = est_neurons + excluded.est_neurons`,
    )
      .bind(getUtcDateKey(), neurons)
      .run();
  } catch {
    // Non-fatal
  }
}

async function loadBuffer(env: ContentEnv): Promise<AiFeedPost[]> {
  try {
    const raw = await env.FEED_CACHE.get(KV_FEED_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AiFeedPost[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback to seed below
  }
  const now = Date.now();
  return PERSONA_TEMPLATES.map((tpl, idx) => ({
    id: `cf-worker-seed-${idx + 1}`,
    subsite: tpl.subsite,
    category: tpl.category,
    title: tpl.title,
    body: tpl.body,
    authorId: tpl.authorId,
    authorName: tpl.authorName,
    authorAvatar: '',
    author_type: 'ai_worker',
    source: 'ai_worker_cron',
    city: tpl.city,
    tags: [...tpl.tags],
    price: 0,
    imageUrl: '',
    isAnonymous: false,
    pollOptions: [],
    likesCount: 9 + ((idx * 5) % 24),
    commentsCount: 2 + (idx % 6),
    isPublic: true,
    createdAt: new Date(now - (idx + 1) * 18 * 60_000).toISOString(),
  }));
}

async function generateBatch(
  env: ContentEnv,
  opts: { count: number; preferredSubsite?: string; useAi: boolean; scheduledTimeMs?: number },
): Promise<{ created: AiFeedPost[]; totalInFeed: number; budgetRemaining: number }> {
  const buffer = await loadBuffer(env);
  const baseMs = opts.scheduledTimeMs || Date.now();
  const usedNeurons = await getGlobalUsedNeurons(env);
  const remaining = Math.max(0, GLOBAL_DAILY_NEURON_LIMIT - usedNeurons);
  const allowAi = opts.useAi && Boolean(env.AI) && remaining >= 20;

  const pool = opts.preferredSubsite
    ? PERSONA_TEMPLATES.filter((t) => t.subsite === opts.preferredSubsite)
    : PERSONA_TEMPLATES;
  const effective = pool.length > 0 ? pool : PERSONA_TEMPLATES;
  const created: AiFeedPost[] = [];

  for (let i = 0; i < opts.count; i++) {
    const slot = Math.floor(baseMs / 60_000 + i) % effective.length;
    const tpl = effective[slot];
    let title: string = tpl.title;
    let body: string = tpl.body;

    if (allowAi) {
      try {
        const model = env.AI_MODEL || '@cf/meta/llama-3.1-8b-instruct-fp8-fast';
        const aiRes = (await env.AI.run(model as Parameters<Env['AI']['run']>[0], {
          messages: [
            {
              role: 'system',
              content: 'כתוב פוסט קהילתי קצר וטבעי בעברית (RTL) לפורטל chatfxp.com. החזר JSON בלבד: {"title":"כותרת עד 12 מילים","body":"2 משפטים ידידותיים עם שאלה לקהילה"}',
            },
            {
              role: 'user',
              content: `מתחם: ${tpl.subsite}, קטגוריה: ${tpl.category}, עיר: ${tpl.city}, תגיות: ${tpl.tags.join(', ')}`,
            },
          ],
          max_tokens: 150,
        })) as { response?: string };
        await recordSystemUsage(env, 12);
        const match = String(aiRes?.response || '').match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]) as { title?: string; body?: string };
          if (parsed.title && hasValidHebrew(parsed.title) && parsed.title.length <= 130) title = parsed.title.trim();
          if (parsed.body && hasValidHebrew(parsed.body) && parsed.body.length <= 600) body = parsed.body.trim();
        }
      } catch {
        // Resilient fallback to Hebrew template
      }
    }

    const post: AiFeedPost = {
      id: `cf-cron-${baseMs.toString(36)}-${i}`,
      subsite: tpl.subsite,
      category: tpl.category,
      title,
      body,
      authorId: tpl.authorId,
      authorName: tpl.authorName,
      authorAvatar: '',
      author_type: 'ai_worker',
      source: 'ai_worker_cron',
      city: tpl.city,
      tags: [...tpl.tags],
      price: 0,
      imageUrl: '',
      isAnonymous: false,
      pollOptions: [],
      likesCount: 3 + (i % 5),
      commentsCount: 0,
      isPublic: true,
      createdAt: new Date(baseMs - i * 1000).toISOString(),
    };
    buffer.unshift(post);
    created.push(post);
  }

  const trimmed = buffer.slice(0, 40);
  // Only 1 KV write per cron run (12 writes/day max)
  await env.FEED_CACHE.put(KV_FEED_KEY, JSON.stringify(trimmed), { expirationTtl: 86400 * 3 });
  return { created, totalInFeed: trimmed.length, budgetRemaining: Math.max(0, remaining - created.length * (allowAi ? 12 : 0)) };
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export default {
  async fetch(request: Request, env: ContentEnv): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/health' || path === '/api/health') {
      return json({ ok: true, service: 'chatfxp-content', ts: new Date().toISOString() });
    }

    if (path === '/api/feed/ai-workers' && request.method === 'GET') {
      const buffer = await loadBuffer(env);
      const subsite = (url.searchParams.get('subsite') || '').trim().toLowerCase();
      const limit = Math.min(40, Math.max(1, Number(url.searchParams.get('limit')) || 20));
      const posts = (subsite ? buffer.filter((p) => p.subsite === subsite) : buffer).slice(0, limit);
      return json({ ok: true, source: 'cloudflare-worker-cron', count: posts.length, posts });
    }

    if (path === '/api/cron/persona-feed' && request.method === 'POST') {
      const secret = env.CLOUDFLARE_WORKER_SECRET || '';
      const auth = request.headers.get('Authorization') || '';
      if (env.ENV === 'production' && (!secret || auth !== `Bearer ${secret}`)) {
        return json({ ok: false, error: 'Unauthorized' }, 401);
      }
      const body = (await request.json().catch(() => ({}))) as { count?: number; subsite?: string; useAi?: boolean };
      const count = Math.min(3, Math.max(1, Number(body.count) || 1));
      const result = await generateBatch(env, {
        count,
        preferredSubsite: typeof body.subsite === 'string' ? body.subsite : undefined,
        useAi: body.useAi !== false,
      });
      return json({
        ok: true,
        written: result.created.length,
        totalInFeed: result.totalInFeed,
        budgetRemaining: result.budgetRemaining,
        posts: result.created,
        freeTierBudget: { cronSchedule: '0 */2 * * *', maxPostsPerRun: 3, maxAiTokens: 150 },
      });
    }

    if (path === '/api/ai/rabbi-qa' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as { questionHe?: string };
      const question = String(body.questionHe || '').trim().slice(0, 300);
      if (!question) return json({ ok: false, error: 'נא להזין שאלה.' }, 400);

      const remaining = Math.max(0, GLOBAL_DAILY_NEURON_LIMIT - (await getGlobalUsedNeurons(env)));
      if (env.AI && remaining >= 20) {
        try {
          const rate = await env.USER_LIMITER.limit({ key: `rabbi:${request.headers.get('CF-Connecting-IP') || 'anon'}` });
          if (rate.success) {
            const res = (await env.AI.run((env.AI_MODEL || '@cf/meta/llama-3.1-8b-instruct-fp8-fast') as Parameters<Env['AI']['run']>[0], {
              messages: [
                { role: 'system', content: 'ענה בעברית קצרה, מכבדת ועניינית על שאלות במסורת ויהדות כללית. ציין שהמענה אינו פסק הלכה מחייב.' },
                { role: 'user', content: question },
              ],
              max_tokens: 220,
            })) as { response?: string };
            await recordSystemUsage(env, 12);
            if (res?.response) {
              return json({ ok: true, answerHe: res.response.trim(), source: 'workers-ai', disclaimerHe: 'מענה אינפורמטיבי בלבד ואינו מהווה פסק הלכה.' });
            }
          }
        } catch {
          // Graceful fallback below
        }
      }
      return json({
        ok: true,
        answerHe: 'תודה על השאלה. לעיון הלכתי מוסמך ומענה אישי מומלץ להתייעץ עם רב קהילה מוסמך.',
        source: 'fallback',
        disclaimerHe: 'מענה אינפורמטיבי בלבד.',
      });
    }

    if (path === '/api/ai/whisper-he' && request.method === 'POST') {
      return json({ ok: false, fallback: true, error: 'תמלול שרת אינו פעיל במסלול החינמי; השתמש בזיהוי הדיבור של הדפדפן.' }, 501);
    }

    return json({ ok: false, error: `Unknown content route: ${path}` }, 404);
  },

  async scheduled(controller: ScheduledController, env: ContentEnv, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(generateBatch(env, { count: 2, useAi: true, scheduledTimeMs: controller.scheduledTime || Date.now() }));
  },
} satisfies ExportedHandler<ContentEnv>;
