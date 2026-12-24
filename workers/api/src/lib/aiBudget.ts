import type { AiQuotaSnapshot } from '../types';

export const AI_MODELS = {
  light: '@cf/meta/llama-3.2-1b-instruct',
  fast: '@cf/meta/llama-3.1-8b-instruct-fp8-fast',
  quality: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
} as const;

export type AiModelId = (typeof AI_MODELS)[keyof typeof AI_MODELS];

// Hard Free-Tier Guardrails (10,000 Neurons/day hard Cloudflare ceiling; keep 1,500 buffer)
export const GLOBAL_DAILY_NEURON_LIMIT = 8500;
export const USER_DAILY_NEURON_LIMIT = 160; // ~8-10 fast drafts/day across 50 editors
export const GLOBAL_HEAVY_70B_DAILY_LIMIT = 15;

export function getUtcDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getNextUtcResetIso(date = new Date()): string {
  const next = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1, 0, 0, 0));
  return next.toISOString();
}

// Exact Cloudflare Workers AI Neuron rates per 1,000 tokens (input / output)
export const NEURON_RATES_PER_1K: Record<AiModelId, { input: number; output: number }> = {
  '@cf/meta/llama-3.2-1b-instruct': { input: 2.45, output: 18.2 },
  '@cf/meta/llama-3.1-8b-instruct-fp8-fast': { input: 4.09, output: 34.9 },
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast': { input: 26.6, output: 204.8 },
};

export function estimateTokensFromText(text: string): number {
  const clean = (text || '').trim();
  if (!clean) return 0;
  // Hebrew UTF-8 averages ~3.2 chars per token on Llama 3 tokenizer
  return Math.max(1, Math.ceil(clean.length / 3.2));
}

export function calculateExactNeurons(model: AiModelId, inputTokens: number, outputTokens: number): number {
  const rates = NEURON_RATES_PER_1K[model] || NEURON_RATES_PER_1K[AI_MODELS.fast];
  const raw = (Math.max(0, inputTokens) / 1000) * rates.input + (Math.max(0, outputTokens) / 1000) * rates.output;
  return Math.max(1, Math.ceil(raw));
}

/**
 * Conservative Neuron pre-flight estimate before calling Workers AI.
 */
export function estimateRequestNeurons(model: AiModelId, maxTokens: number, estInputTokens = 240): number {
  const clampedOutput = Math.max(64, Math.min(700, maxTokens));
  return calculateExactNeurons(model, estInputTokens, clampedOutput);
}

export async function checkGlobalCircuitBreaker(env: Env): Promise<{
  tripped: boolean;
  globalUsed: number;
  globalLimit: number;
  globalRemaining: number;
  resetUtc: string;
}> {
  const usageDate = getUtcDateKey();
  const row = await env.DB.prepare(
    'SELECT COALESCE(SUM(est_neurons), 0) AS total_neurons FROM ai_usage_daily WHERE usage_date = ?',
  )
    .bind(usageDate)
    .first<{ total_neurons: number }>();
  const globalUsed = Number(row?.total_neurons ?? 0);
  const globalRemaining = Math.max(0, GLOBAL_DAILY_NEURON_LIMIT - globalUsed);
  return {
    tripped: globalUsed >= GLOBAL_DAILY_NEURON_LIMIT,
    globalUsed,
    globalLimit: GLOBAL_DAILY_NEURON_LIMIT,
    globalRemaining,
    resetUtc: getNextUtcResetIso(),
  };
}

export async function getAiQuotaSnapshot(env: Env, userId: string): Promise<AiQuotaSnapshot> {
  const usageDate = getUtcDateKey();
  const [globalRow, userRow] = await Promise.all([
    env.DB.prepare(
      `SELECT
        COALESCE(SUM(est_neurons), 0) AS total_neurons,
        COALESCE(SUM(heavy_calls_count), 0) AS total_heavy
       FROM ai_usage_daily
       WHERE usage_date = ?`,
    )
      .bind(usageDate)
      .first<{ total_neurons: number; total_heavy: number }>(),
    env.DB.prepare(
      `SELECT COALESCE(est_neurons, 0) AS user_neurons
       FROM ai_usage_daily
       WHERE usage_date = ? AND user_id = ?
       LIMIT 1`,
    )
      .bind(usageDate, userId)
      .first<{ user_neurons: number }>(),
  ]);

  const globalUsed = Number(globalRow?.total_neurons ?? 0);
  const heavyUsed = Number(globalRow?.total_heavy ?? 0);
  const userUsed = Number(userRow?.user_neurons ?? 0);

  return {
    usageDate,
    globalUsed,
    globalLimit: GLOBAL_DAILY_NEURON_LIMIT,
    globalRemaining: Math.max(0, GLOBAL_DAILY_NEURON_LIMIT - globalUsed),
    userUsed,
    userLimit: USER_DAILY_NEURON_LIMIT,
    userRemaining: Math.max(0, USER_DAILY_NEURON_LIMIT - userUsed),
    heavyUsed,
    heavyLimit: GLOBAL_HEAVY_70B_DAILY_LIMIT,
    heavyRemaining: Math.max(0, GLOBAL_HEAVY_70B_DAILY_LIMIT - heavyUsed),
    resetUtc: getNextUtcResetIso(),
  };
}

export function buildQuotaHeaders(quota: AiQuotaSnapshot, modelUsed?: string): Record<string, string> {
  const headers: Record<string, string> = {
    'X-AI-Global-Remaining': String(quota.globalRemaining),
    'X-AI-User-Remaining': String(quota.userRemaining),
    'X-AI-Reset-Utc': quota.resetUtc,
  };
  if (modelUsed) {
    headers['X-AI-Model-Used'] = modelUsed;
  }
  return headers;
}

export interface BudgetCheckResult {
  allowed: boolean;
  status?: number;
  errorHe?: string;
  fallbackHintHe?: string;
  model: AiModelId;
  downgradedFromQuality: boolean;
  estimatedNeurons: number;
  quota: AiQuotaSnapshot;
}

/**
 * Enforces:
 * 1) Per-minute USER_LIMITER (8 req / 60s)
 * 2) Global daily soft cap (8,500 est. Neurons/day)
 * 3) Per-user daily cap (160 est. Neurons/user/day)
 * 4) Heavy 70B daily cap (15 calls/day account-wide -> auto-downgrade to 8B)
 */
export async function checkAndSelectModel(
  env: Env,
  userId: string,
  requestedModel: AiModelId,
  maxTokens: number,
  simulate429 = false,
): Promise<BudgetCheckResult> {
  const quota = await getAiQuotaSnapshot(env, userId);

  if (simulate429 && (env.ENV as string) !== 'production') {
    return {
      allowed: false,
      status: 429,
      errorHe: 'תקציב ה-AI היומי החינמי מוצה (מצב סימולציה 429). המכסה תתאפס ב-00:00 UTC.',
      fallbackHintHe: 'ניתן להמשיך לערוך ולנהל משימות באופן ידני או להשתמש בתבניות מוכנות עד האיפוס.',
      model: requestedModel,
      downgradedFromQuality: false,
      estimatedNeurons: 0,
      quota: { ...quota, userRemaining: 0, globalRemaining: 0 },
    };
  }

  // 1. Per-minute rate limiter binding
  try {
    const rate = await env.USER_LIMITER.limit({ key: `ai:${userId}` });
    if (!rate.success) {
      return {
        allowed: false,
        status: 429,
        errorHe: 'חרגת ממגבלת הבקשות לדקה (עד 8 בקשות AI בדקה לעורך). המתן מספר שניות ונסה שוב.',
        fallbackHintHe: 'טיפ: השתמש בתוכנית מרוכזת אחת במקום הרבה בקשות קטנות.',
        model: requestedModel,
        downgradedFromQuality: false,
        estimatedNeurons: 0,
        quota,
      };
    }
  } catch {
    // Allow gracefully if local wrangler dev rate limiter shim is unavailable
  }

  // 2. Auto-downgrade 70B quality model if account-wide 15/day cap is reached
  let model: AiModelId = requestedModel;
  let downgradedFromQuality = false;
  if (model === AI_MODELS.quality && quota.heavyRemaining <= 0) {
    model = AI_MODELS.fast;
    downgradedFromQuality = true;
  }

  const estNeurons = estimateRequestNeurons(model, maxTokens);

  // 3. Global soft cap (8,500/day)
  if (quota.globalRemaining < estNeurons) {
    return {
      allowed: false,
      status: 429,
      errorHe: 'תקציב ה-Neurons היומי המשותף של הצוות (Free Tier) הגיע לרף הבטיחות. יתאפס ב-00:00 UTC.',
      fallbackHintHe: 'הלוח השיתופי נשאר פתוח לעריכה ידנית ויצירת משימות ללא AI עד האיפוס.',
      model,
      downgradedFromQuality,
      estimatedNeurons: estNeurons,
      quota,
    };
  }

  // 4. Per-user daily cap (160/user/day)
  if (quota.userRemaining < estNeurons) {
    return {
      allowed: false,
      status: 429,
      errorHe: `ניצלת את מכסת ה-AI האישית שלך להיום (${quota.userUsed}/${quota.userLimit} Neurons). המכסה תתאפס ב-00:00 UTC.`,
      fallbackHintHe: 'ניתן עדיין ליצור, לערוך ולשבץ משימות בלוח ה-Kanban ידנית או להמתין לאיפוס.',
      model,
      downgradedFromQuality,
      estimatedNeurons: estNeurons,
      quota,
    };
  }

  return {
    allowed: true,
    model,
    downgradedFromQuality,
    estimatedNeurons: estNeurons,
    quota,
  };
}

export async function recordAiUsage(
  env: Env,
  userId: string,
  estNeurons: number,
  isHeavyModel: boolean,
): Promise<AiQuotaSnapshot> {
  const usageDate = getUtcDateKey();
  const heavyInc = isHeavyModel ? 1 : 0;
  await env.DB.prepare(
    `INSERT INTO ai_usage_daily (usage_date, user_id, requests_count, est_neurons, heavy_calls_count)
     VALUES (?, ?, 1, ?, ?)
     ON CONFLICT(usage_date, user_id) DO UPDATE SET
       requests_count = requests_count + 1,
       est_neurons = est_neurons + excluded.est_neurons,
       heavy_calls_count = heavy_calls_count + excluded.heavy_calls_count`,
  )
    .bind(usageDate, userId, estNeurons, heavyInc)
    .run();

  return getAiQuotaSnapshot(env, userId);
}
