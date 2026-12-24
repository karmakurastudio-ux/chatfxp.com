// Module 5: Credit & Cost Protection — zero-cost MICRO_REACTIONS KV pools + AI Gateway guarded LLM/TTS

const USER_DAILY_TOKEN_CAP = 2500;
const USER_DAILY_CALL_CAP = 15;
const GLOBAL_DAILY_TOKEN_CAP = 80000;

const DEFAULT_REACTION_POOLS: Record<string, string[]> = {
  poll_voted: [
    'בחירה חדה! לגמרי איתך בצד הזה.',
    'האמת שגם אני הייתי מצביע/ה ככה בלי לחשוב פעמיים.',
    'אהבתי את הבחירה — נראה שרוב הקהילה דווקא בכיוון שלך.',
    'בול! שאלה טובה והצבעה עוד יותר טובה.',
  ],
  track_shared: [
    'איזה טעם במוזיקה! שומרת לי את זה לסט של הערב.',
    'וייב מעולה — מתאים בול לרקע עכשיו.',
    'וואו, קטע חזק! תודה ששיתפת.',
    'מרים את האווירה מיד, שיחקת אותה.',
  ],
  greeting: [
    'היי! כיף לראות אותך כאן, איך עובר היום שלך?',
    'אהלן! טוב שבאת, בדיוק התעדכנו פה כמה דיונים מעניינים.',
    'שלום שלום! מה הווייב היום — רגוע או אנרגטי?',
  ],
  late_night: [
    'שעה מאוחרת כבר... אולי כוס מים, לעצום עיניים ולתת למוח לנוח?',
    'הלילה ארוך אבל שינה טובה מחר תעשה פלאים. אולי נמשיך מחר בבוקר רעננים?',
    'היי, שים לב לשעה — קח נשימה עמוקה, תניח את המסך ולך לישון טוב.',
  ],
  opposite_nudge: [
    'מרגיש שהראש עמוס קצת? 5 דקות הליכה בחוץ או כוס מים קרים משנים הכל.',
    'עצור רגע מהגלילה — תמתח את הכתפיים, שתה קפה או מים, ותחזור בכוחות חדשים.',
    'אם האנרגיה נמוכה היום, אימון קצר או הליכה עם מוזיקה טובה יכולים להרים אותך לגמרי.',
  ],
  group_joined: [
    'ברוך הבא לקבוצה! יש פה אחלה אנשים ודיונים פתוחים.',
    'כיף שהצטרפת — תרגיש לגמרי בבית לשאול או לשתף.',
  ],
  post_seen: [
    'ראית את הדיון הזה? ממש מעניין מה אנשים כתבו שם.',
    'נושא שמעורר פה מלא תגובות היום.',
  ],
};

function utcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Strips any forbidden tech-exposure words per SITE_MANIFEST.md before returning text to UI.
 */
export function sanitizeZeroTechHebrew(raw: string): string {
  return raw
    .replace(/\b(AI|Bot|Model|Algorithm|LLM|GPT)\b/gi, '')
    .replace(/(בינה מלאכותית|בוט|מודל|אלגוריתם)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export async function getMicroReaction(
  env: Env,
  reactionsKey: string,
  category: string,
  seed: number,
): Promise<string> {
  try {
    const raw = await env.MICRO_REACTIONS.get(reactionsKey || 'reactions:he-IL');
    if (raw) {
      const pools = JSON.parse(raw) as Record<string, string[]>;
      const list = pools[category];
      if (Array.isArray(list) && list.length > 0) {
        return list[Math.abs(seed) % list.length];
      }
    }
  } catch {
    // Use built-in zero-cost pool below
  }
  const fallback = DEFAULT_REACTION_POOLS[category] || DEFAULT_REACTION_POOLS.greeting;
  return fallback[Math.abs(seed) % fallback.length];
}

export async function checkAndConsumeAiCredits(
  env: Env,
  scopeId: string,
  estTokens: number,
): Promise<{ allowed: boolean; remainingTokens: number }> {
  const dateKey = utcDateKey();
  const safeScope = scopeId.slice(0, 80) || 'anon';
  try {
    const [userRow, globalRow] = await Promise.all([
      env.DB.prepare(
        'SELECT calls_count, est_tokens FROM core_ai_daily_credits WHERE usage_date = ? AND scope_id = ? LIMIT 1',
      )
        .bind(dateKey, safeScope)
        .first<{ calls_count: number; est_tokens: number }>(),
      env.DB.prepare(
        'SELECT COALESCE(SUM(est_tokens), 0) AS total_tokens FROM core_ai_daily_credits WHERE usage_date = ?',
      )
        .bind(dateKey)
        .first<{ total_tokens: number }>(),
    ]);

    const usedCalls = Number(userRow?.calls_count ?? 0);
    const usedTokens = Number(userRow?.est_tokens ?? 0);
    const globalTokens = Number(globalRow?.total_tokens ?? 0);

    if (
      usedCalls >= USER_DAILY_CALL_CAP ||
      usedTokens + estTokens > USER_DAILY_TOKEN_CAP ||
      globalTokens + estTokens > GLOBAL_DAILY_TOKEN_CAP
    ) {
      return { allowed: false, remainingTokens: Math.max(0, USER_DAILY_TOKEN_CAP - usedTokens) };
    }

    await env.DB.prepare(
      `INSERT INTO core_ai_daily_credits (usage_date, scope_id, calls_count, est_tokens)
       VALUES (?, ?, 1, ?)
       ON CONFLICT(usage_date, scope_id) DO UPDATE SET
         calls_count = calls_count + 1,
         est_tokens = est_tokens + excluded.est_tokens`,
    )
      .bind(dateKey, safeScope, estTokens)
      .run();

    return {
      allowed: true,
      remainingTokens: Math.max(0, USER_DAILY_TOKEN_CAP - (usedTokens + estTokens)),
    };
  } catch {
    return { allowed: true, remainingTokens: USER_DAILY_TOKEN_CAP };
  }
}

export async function runGuardedLlm(
  env: Env,
  scopeId: string,
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  opts: { maxTokens?: number; cacheTtl?: number; skipCache?: boolean } = {},
): Promise<string | null> {
  if (!env.AI) return null;
  const maxTokens = Math.max(40, Math.min(350, opts.maxTokens ?? 160));
  const credit = await checkAndConsumeAiCredits(env, scopeId, maxTokens + 120);
  if (!credit.allowed) return null;

  try {
    const model = (env.AI_MODEL || '@cf/meta/llama-3.1-8b-instruct-fp8-fast') as Parameters<Env['AI']['run']>[0];
    const gatewayId = (env.AI_GATEWAY_ID || '').trim();
    const runOpts = gatewayId
      ? {
          gateway: {
            id: gatewayId,
            skipCache: Boolean(opts.skipCache),
            cacheTtl: opts.skipCache ? undefined : (opts.cacheTtl ?? 1800),
          },
        }
      : undefined;

    const result = (await env.AI.run(
      model,
      { messages, max_tokens: maxTokens } as Parameters<Env['AI']['run']>[1],
      runOpts as Parameters<Env['AI']['run']>[2],
    )) as { response?: string };

    const reply = typeof result?.response === 'string' ? sanitizeZeroTechHebrew(result.response) : '';
    return reply || null;
  } catch {
    return null;
  }
}

async function hashTextHex(input: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(bytes))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Generates or fetches a cached 4-second voice-note clip.
 * Uses R2 AUDIO_BUCKET when bound; gracefully degrades to spokenText-only voice_note if R2 or TTS is unavailable.
 */
export async function generateOrFetchVoiceClip(
  env: Env,
  siteId: string,
  spokenText: string,
  scopeId: string,
): Promise<{ audioUrl?: string; spokenText: string; durationLabel: string }> {
  const cleanText = sanitizeZeroTechHebrew(spokenText).slice(0, 240);
  const clipHash = await hashTextHex(`${siteId}:${cleanText}`);
  const r2Key = `voice/${siteId}/${clipHash}.mp3`;
  const publicPath = `/api/media/audio/${encodeURIComponent(r2Key)}`;

  // Check R2 cache first when AUDIO_BUCKET is bound
  const bucket = (env as unknown as { AUDIO_BUCKET?: R2Bucket }).AUDIO_BUCKET;
  if (bucket) {
    try {
      const head = await bucket.head(r2Key);
      if (head) {
        return { audioUrl: publicPath, spokenText: cleanText, durationLabel: '0:04' };
      }
      const credit = await checkAndConsumeAiCredits(env, scopeId, 180);
      if (credit.allowed && env.AI) {
        const ttsModel = (env.AI_TTS_MODEL || '@cf/myshell-ai/melotts') as Parameters<Env['AI']['run']>[0];
        const ttsOut = (await env.AI.run(ttsModel, {
          prompt: cleanText,
          lang: 'en',
        } as Parameters<Env['AI']['run']>[1])) as { audio?: string } | ArrayBuffer | ReadableStream;

        let audioBytes: ArrayBuffer | Uint8Array | null = null;
        if (ttsOut instanceof ArrayBuffer) {
          audioBytes = ttsOut;
        } else if (ttsOut && typeof ttsOut === 'object' && 'audio' in ttsOut && typeof ttsOut.audio === 'string') {
          const bin = atob(ttsOut.audio);
          const arr = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i += 1) arr[i] = bin.charCodeAt(i);
          audioBytes = arr;
        }
        if (audioBytes) {
          await bucket.put(r2Key, audioBytes, {
            httpMetadata: { contentType: 'audio/mpeg', cacheControl: 'public, max-age=2592000' },
          });
          return { audioUrl: publicPath, spokenText: cleanText, durationLabel: '0:04' };
        }
      }
    } catch {
      // Graceful fallback to text-driven voice note bubble
    }
  }

  return { spokenText: cleanText, durationLabel: '0:04' };
}
