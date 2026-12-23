import type { AuthUser } from '../types';
import { logError } from './http';

const SESSION_COOKIE_NAME = 'chatfxp_session';
const SESSION_TTL_SEC = 14 * 24 * 60 * 60;

interface SessionPayload {
  sub: string;
  email: string;
  role: 'user' | 'editor' | 'admin';
  exp: number;
}

interface UserDbRow {
  id: string;
  email: string;
  full_name?: string;
  display_name: string;
  username?: string;
  dob?: string;
  alt_nickname?: string;
  use_alt_nickname_default?: number;
  auth_provider?: 'google' | 'email_otp';
  role: 'user' | 'editor' | 'admin';
  city: string;
  country: string;
  avatar_url: string;
  bio: string;
  interests_json: string;
  password_hash: string;
  created_at?: string;
  updated_at?: string;
  is_active?: number;
}

function getSessionSecret(env: Env): string {
  if (env.SESSION_SECRET && env.SESSION_SECRET.length >= 16) {
    return env.SESSION_SECRET;
  }
  if ((env.ENV as string) === 'production') {
    throw new Error('SESSION_SECRET is required in production');
  }
  return 'dev-only-chatfxp-local-fallback-secret-key';
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

async function constantTimeEqualStrings(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  return crypto.subtle.timingSafeEqual(hashA, hashB);
}

export async function signSessionToken(payload: Omit<SessionPayload, 'exp'>, env: Env): Promise<string> {
  const headerB64 = toBase64Url(new TextEncoder().encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
  };
  const payloadB64 = toBase64Url(new TextEncoder().encode(JSON.stringify(fullPayload)));
  const signingInput = `${headerB64}.${payloadB64}`;
  const key = await importHmacKey(getSessionSecret(env));
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signingInput));
  return `${signingInput}.${toBase64Url(new Uint8Array(sig))}`;
}

export async function verifySessionToken(token: string, env: Env): Promise<SessionPayload | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  try {
    const signingInput = `${headerB64}.${payloadB64}`;
    const key = await importHmacKey(getSessionSecret(env));
    const expectedSig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signingInput));
    const expectedB64 = toBase64Url(new Uint8Array(expectedSig));
    const valid = await constantTimeEqualStrings(sigB64, expectedB64);
    if (!valid) return null;

    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64))) as SessionPayload;
    if (!payload.sub || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100_000, hash: 'SHA-256' },
    keyMaterial,
    256,
  );
  return `${toBase64Url(salt)}.${toBase64Url(new Uint8Array(derived))}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('.');
  if (parts.length !== 2) return false;
  try {
    const salt = fromBase64Url(parts[0]);
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits'],
    );
    const derived = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations: 100_000, hash: 'SHA-256' },
      keyMaterial,
      256,
    );
    return constantTimeEqualStrings(toBase64Url(new Uint8Array(derived)), parts[1]);
  } catch {
    return false;
  }
}

export function parseCookieHeader(cookieHeader: string | null): Record<string, string> {
  const map: Record<string, string> = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    map[key] = decodeURIComponent(val);
  }
  return map;
}

export function buildSessionCookie(token: string, isProd: boolean): string {
  const flags = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${SESSION_TTL_SEC}`,
    isProd ? 'SameSite=None; Secure' : 'SameSite=Lax',
  ];
  return flags.join('; ');
}

export function buildClearSessionCookie(isProd: boolean): string {
  return [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    isProd ? 'SameSite=None; Secure' : 'SameSite=Lax',
  ].join('; ');
}

function rowToAuthUser(row: UserDbRow, authMethod: AuthUser['authMethod']): AuthUser {
  let interests: string[] = [];
  try {
    const parsed = JSON.parse(row.interests_json || '[]') as unknown;
    if (Array.isArray(parsed)) {
      interests = parsed.filter((x): x is string => typeof x === 'string');
    }
  } catch {
    interests = [];
  }
  return {
    id: row.id,
    email: row.email,
    full_name: row.full_name || row.display_name || '',
    displayName: row.display_name,
    username: row.username || '',
    dob: row.dob || '',
    alt_nickname: row.alt_nickname || '',
    use_alt_nickname_default: Boolean(row.use_alt_nickname_default),
    auth_provider: row.auth_provider === 'google' ? 'google' : 'email_otp',
    role: row.role,
    city: row.city,
    country: row.country,
    avatarUrl: row.avatar_url,
    bio: row.bio,
    interests,
    created_at: row.created_at,
    updated_at: row.updated_at,
    is_active: row.is_active !== 0,
    authMethod,
  };
}

/**
 * Verifies Cloudflare Zero Trust Access JWT (`Cf-Access-Jwt-Assertion`) using RS256 JWKS
 * cached in caches.default for 1 hour.
 */
async function verifyCloudflareAccessJwt(
  jwt: string,
  env: Env,
): Promise<{ email: string; sub: string } | null> {
  const teamDomain = (env.ACCESS_TEAM_DOMAIN || '').trim().replace(/\/+$/, '');
  const expectedAud = (env.ACCESS_AUD || '').trim();
  if (!teamDomain || !expectedAud) return null;

  const parts = jwt.split('.');
  if (parts.length !== 3) return null;
  try {
    const header = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[0]))) as {
      kid?: string;
      alg?: string;
    };
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[1]))) as {
      email?: string;
      sub?: string;
      aud?: string[] | string;
      exp?: number;
      iss?: string;
    };
    if (!payload.email || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    const audList = Array.isArray(payload.aud) ? payload.aud : payload.aud ? [payload.aud] : [];
    if (!audList.includes(expectedAud)) {
      return null;
    }

    const certsUrl = `${teamDomain}/cdn-cgi/access/certs`;
    const cache = caches.default;
    const cacheKey = new Request(certsUrl, { method: 'GET' });
    let certsRes = await cache.match(cacheKey);
    if (!certsRes) {
      const fresh = await fetch(certsUrl, { signal: AbortSignal.timeout(4000) });
      if (!fresh.ok) return null;
      certsRes = new Response(fresh.body, {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=3600',
        },
      });
      await cache.put(cacheKey, certsRes.clone());
    }

    const jwks = (await certsRes.json()) as { keys?: Array<JsonWebKey & { kid?: string }> };
    const jwk = (jwks.keys || []).find((k) => !header.kid || k.kid === header.kid);
    if (!jwk) return null;

    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const verified = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      cryptoKey,
      fromBase64Url(parts[2]),
      new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
    );
    if (!verified) return null;
    return { email: payload.email.toLowerCase(), sub: payload.sub || payload.email };
  } catch (err) {
    logError('cf_access_jwt_verify_failed', err);
    return null;
  }
}

export async function getSessionUser(request: Request, env: Env): Promise<AuthUser | null> {
  // 1. Check Authorization: Bearer <token> or session cookie
  const authHeader = request.headers.get('Authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const cookies = parseCookieHeader(request.headers.get('Cookie'));
  const token = bearer || cookies[SESSION_COOKIE_NAME] || '';

  if (token) {
    const payload = await verifySessionToken(token, env);
    if (payload) {
      const row = await env.DB.prepare(
        `SELECT id, email, full_name, display_name, username, dob, alt_nickname,
                use_alt_nickname_default, auth_provider, role, city, country,
                avatar_url, bio, interests_json, password_hash, created_at, updated_at, is_active
         FROM users WHERE id = ? AND is_active != 0 LIMIT 1`,
      )
        .bind(payload.sub)
        .first<UserDbRow>();
      if (row) return rowToAuthUser(row, 'session');
    }
  }
  return null;
}

/**
 * Resolves an admin/editor caller for /api/admin/* routes:
 * 1) Verified Cloudflare Zero Trust Access JWT (`Cf-Access-Jwt-Assertion`)
 * 2) Authenticated session user whose D1 role is `admin` or `editor`
 * 3) Local dev fallback header (`X-Dev-Admin-Email`) STRICTLY DISABLED in production (`ENV === 'production'`)
 */
export async function requireAdminUser(request: Request, env: Env): Promise<AuthUser | null> {
  const isProduction = (env.ENV as string) === 'production';

  // Tier 1: Cloudflare Zero Trust Access JWT
  const accessJwt = request.headers.get('Cf-Access-Jwt-Assertion');
  if (accessJwt) {
    const verified = await verifyCloudflareAccessJwt(accessJwt, env);
    if (verified) {
      const existing = await env.DB.prepare(
        'SELECT id, email, display_name, role, city, country, avatar_url, bio, interests_json, password_hash FROM users WHERE email = ? LIMIT 1',
      )
        .bind(verified.email)
        .first<UserDbRow>();
      if (existing) {
        return rowToAuthUser(existing, 'access_jwt');
      }
      // Auto-provision authorized Zero Trust editor (<= 50 seats managed in Access)
      const newId = `cf-editor-${crypto.randomUUID().slice(0, 8)}`;
      const displayName = verified.email.split('@')[0];
      await env.DB.prepare(
        `INSERT OR IGNORE INTO users (id, email, display_name, role, city, country, avatar_url, bio, interests_json)
         VALUES (?, ?, ?, 'editor', 'תל אביב-יפו', 'IL', '', 'עורך קהילה מאומת ב-Zero Trust', '[]')`,
      )
        .bind(newId, verified.email, displayName)
        .run();
      return {
        id: newId,
        email: verified.email,
        displayName,
        role: 'editor',
        city: 'תל אביב-יפו',
        country: 'IL',
        avatarUrl: '',
        bio: 'עורך קהילה מאומת ב-Zero Trust',
        interests: [],
        authMethod: 'access_jwt',
      };
    }
  }

  // Tier 2: HMAC session user with admin/editor role in D1
  const sessionUser = await getSessionUser(request, env);
  if (sessionUser && (sessionUser.role === 'admin' || sessionUser.role === 'editor')) {
    return sessionUser;
  }

  // Tier 3: Local dev fallback header — STRICTLY DISABLED when ENV === 'production'
  if (!isProduction) {
    const devEmail = (request.headers.get('X-Dev-Admin-Email') || '').trim().toLowerCase();
    if (devEmail) {
      const existing = await env.DB.prepare(
        'SELECT id, email, display_name, role, city, country, avatar_url, bio, interests_json, password_hash FROM users WHERE email = ? LIMIT 1',
      )
        .bind(devEmail)
        .first<UserDbRow>();
      if (existing) {
        return rowToAuthUser(existing, 'dev_fallback');
      }
      const roleHeader = request.headers.get('X-Dev-Admin-Role');
      const role: 'admin' | 'editor' = roleHeader === 'admin' ? 'admin' : 'editor';
      return {
        id: 'admin-founder',
        email: devEmail,
        displayName: devEmail.split('@')[0],
        role,
        city: 'תל אביב-יפו',
        country: 'IL',
        avatarUrl: '',
        bio: 'מצב פיתוח מקומי (Dev Admin)',
        interests: [],
        authMethod: 'dev_fallback',
      };
    }
  }

  return null;
}
