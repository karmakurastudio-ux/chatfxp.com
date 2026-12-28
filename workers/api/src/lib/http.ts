export function logInfo(event: string, data: Record<string, unknown> = {}): void {
  console.log(JSON.stringify({ level: 'info', event, ts: new Date().toISOString(), ...data }));
}

export function logError(event: string, error: unknown, data: Record<string, unknown> = {}): void {
  console.error(
    JSON.stringify({
      level: 'error',
      event,
      ts: new Date().toISOString(),
      error: error instanceof Error ? error.message : String(error),
      ...data,
    }),
  );
}

export function parseAllowedOrigins(raw: string | undefined): string[] {
  if (!raw) return ['https://chatfxp.com', 'http://localhost:5173'];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function resolveCorsOrigin(request: Request, env: Env): string | null {
  const origin = request.headers.get('Origin');
  if (!origin) return null;
  const allowed = parseAllowedOrigins(env.ALLOWED_ORIGIN).filter((a) => a !== '*');
  if (allowed.includes(origin)) return origin;
  // Allow *.chatfxp.com subdomains over HTTPS when chatfxp.com is permitted
  if (
    allowed.some((a) => a === 'https://chatfxp.com') &&
    /^https:\/\/([a-z0-9-]+\.)?chatfxp\.com$/i.test(origin)
  ) {
    return origin;
  }
  return null;
}

export function buildCorsHeaders(request: Request, env: Env): Headers {
  const headers = new Headers();
  const matchedOrigin = resolveCorsOrigin(request, env);
  if (matchedOrigin) {
    headers.set('Access-Control-Allow-Origin', matchedOrigin);
    headers.set('Access-Control-Allow-Credentials', 'true');
    headers.set('Vary', 'Origin');
  }
  headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
  const isProd = (env.ENV as string) === 'production';
  headers.set(
    'Access-Control-Allow-Headers',
    isProd
      ? 'Content-Type, Authorization, X-CSRF-Token, Cf-Access-Jwt-Assertion, X-Turnstile-Token'
      : 'Content-Type, Authorization, X-CSRF-Token, Cf-Access-Jwt-Assertion, X-Dev-Admin-Email, X-Dev-Admin-Role, X-Turnstile-Token',
  );
  headers.set(
    'Access-Control-Expose-Headers',
    'X-AI-Global-Remaining, X-AI-User-Remaining, X-AI-Reset-Utc, X-AI-Model-Used',
  );
  return headers;
}

export function handleOptions(request: Request, env: Env): Response {
  const headers = buildCorsHeaders(request, env);
  headers.set('Access-Control-Max-Age', '86400');
  return new Response(null, { status: 204, headers });
}

export function jsonResponse(
  request: Request,
  env: Env,
  payload: unknown,
  init: { status?: number; headers?: Record<string, string>; cacheControl?: string } = {},
): Response {
  const headers = buildCorsHeaders(request, env);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  if (init.cacheControl) {
    headers.set('Cache-Control', init.cacheControl);
  }
  if (init.headers) {
    for (const [k, v] of Object.entries(init.headers)) {
      headers.set(k, v);
    }
  }
  return new Response(JSON.stringify(payload), {
    status: init.status ?? 200,
    headers,
  });
}

export function errorResponse(
  request: Request,
  env: Env,
  message: string,
  status = 400,
  extra: Record<string, unknown> = {},
): Response {
  return jsonResponse(
    request,
    env,
    { ok: false, error: message, ...extra },
    { status },
  );
}

export async function readJsonBody<T>(request: Request, maxBytes = 64 * 1024): Promise<T | null> {
  const len = Number(request.headers.get('Content-Length') || '0');
  if (Number.isFinite(len) && len > maxBytes) {
    return null;
  }
  try {
    const text = await request.text();
    if (text.length > maxBytes) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

/**
 * Optional Cloudflare Turnstile verification stub.
 * Enabled automatically only when TURNSTILE_SECRET_KEY secret is configured.
 */
export async function verifyTurnstileIfEnabled(
  request: Request,
  env: Env,
  tokenFromBody?: string,
): Promise<{ ok: boolean; error?: string }> {
  const secret = env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    return { ok: true };
  }
  const token = (tokenFromBody || request.headers.get('X-Turnstile-Token') || '').trim();
  if (!token) {
    return { ok: false, error: 'נדרש אימות אבטחה (Turnstile) לפני המשך.' };
  }
  try {
    const form = new URLSearchParams();
    form.set('secret', secret);
    form.set('response', token);
    const ip = request.headers.get('CF-Connecting-IP');
    if (ip) form.set('remoteip', ip);

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) {
      return { ok: false, error: 'שגיאה באימות Turnstile מול השרת.' };
    }
    const data = (await res.json()) as { success?: boolean };
    return data.success ? { ok: true } : { ok: false, error: 'אימות Turnstile נכשל — נסה שוב.' };
  } catch (err) {
    logError('turnstile_verify_failed', err);
    return { ok: false, error: 'לא ניתן היה להשלים אימות Turnstile כרגע.' };
  }
}
