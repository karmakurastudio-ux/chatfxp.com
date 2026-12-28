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

export const FIREBASE_PROJECT_ID = 'rosy-bonbon-bvc14';
export const FOUNDER_EMAIL = 'karmakurastudio@gmail.com';
const FIREBASE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture: string;
  role: 'founder' | 'admin' | 'sub_admin' | 'system_user' | 'user';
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
  onboarding_completed?: number;
  preferred_topics_json?: string;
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
  let preferredTopics: string[] = [];
  try {
    const parsed = JSON.parse(row.preferred_topics_json || '[]') as unknown;
    if (Array.isArray(parsed)) {
      preferredTopics = parsed.filter((x): x is string => typeof x === 'string');
    }
  } catch {
    preferredTopics = [];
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
    onboarding_completed: Boolean(row.onboarding_completed),
    preferred_topics: preferredTopics,
    authMethod,
  };
}

export function extractBearerToken(request: Request): string | null {
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

async function fetchFirebaseJwks(forceRefresh = false): Promise<Array<JsonWebKey & { kid?: string }>> {
  const cache = caches.default;
  const cacheKey = new Request(FIREBASE_JWKS_URL, { method: 'GET' });
  if (!forceRefresh) {
    const cached = await cache.match(cacheKey);
    if (cached) {
      const data = (await cached.json()) as { keys?: Array<JsonWebKey & { kid?: string }> };
      if (Array.isArray(data.keys) && data.keys.length > 0) return data.keys;
    }
  }
  const fresh = await fetch(FIREBASE_JWKS_URL, { signal: AbortSignal.timeout(4000) });
  if (!fresh.ok) return [];
  const data = (await fresh.json()) as { keys?: Array<JsonWebKey & { kid?: string }> };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  if (keys.length > 0) {
    await cache.put(
      cacheKey,
      new Response(JSON.stringify({ keys }), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        },
      }),
    );
  }
  return keys;
}

/**
 * Cryptographically verifies a Firebase Auth RS256 ID Token (`aud: rosy-bonbon-bvc14`)
 * against Google's official JWKS (cached 1h in caches.default).
 */
export async function verifyFirebaseIdToken(rawToken: string): Promise<VerifiedFirebaseUser | null> {
  if (!rawToken || rawToken.length > 8192) return null;
  const parts = rawToken.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[0]))) as {
      alg?: string;
      kid?: string;
    };
    if (header.alg !== 'RS256' || !header.kid) return null;

    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[1]))) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
      role?: string;
    };

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
    if (!payload.sub || typeof payload.sub !== 'string' || payload.sub.length > 128) return null;
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
    if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;

    let keys = await fetchFirebaseJwks(false);
    let jwk = keys.find((k) => k.kid === header.kid);
    if (!jwk) {
      keys = await fetchFirebaseJwks(true);
      jwk = keys.find((k) => k.kid === header.kid);
    }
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

    const email = typeof payload.email === 'string' ? payload.email.toLowerCase().trim() : '';
    const emailVerified = payload.email_verified === true;
    const role: VerifiedFirebaseUser['role'] =
      emailVerified && email === FOUNDER_EMAIL
        ? 'founder'
        : payload.role === 'admin' || payload.role === 'sub_admin' || payload.role === 'system_user'
          ? payload.role
          : 'user';

    return {
      uid: payload.sub,
      email,
      emailVerified,
      name: typeof payload.name === 'string' ? payload.name.trim().slice(0, 80) : '',
      picture: typeof payload.picture === 'string' ? payload.picture.trim().slice(0, 500) : '',
      role,
    };
  } catch (err) {
    logError('firebase_jwt_verify_failed', err);
    return null;
  }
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
    if (header.alg !== 'RS256' || !header.kid) {
      return null;
    }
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
    const normalizedIss = (payload.iss || '').trim().replace(/\/+$/, '');
    if (normalizedIss !== teamDomain) {
      return null;
    }
    const audList = Array.isArray(payload.aud) ? payload.aud : payload.aud ? [payload.aud] : [];
    if (!audList.includes(expectedAud)) {
      return null;
    }

    const certsUrl = `${teamDomain}/cdn-cgi/access/certs`;
    const cache = caches.default;
    const cacheKey = new Request(certsUrl, { method: 'GET' });
    const fetchJwks = async (bypassCache: boolean): Promise<Array<JsonWebKey & { kid?: string }>> => {
      if (!bypassCache) {
        const cached = await cache.match(cacheKey);
        if (cached) {
          const parsed = (await cached.json()) as { keys?: Array<JsonWebKey & { kid?: string }> };
          return parsed.keys || [];
        }
      }
      const fresh = await fetch(certsUrl, { signal: AbortSignal.timeout(4000) });
      if (!fresh.ok) return [];
      const text = await fresh.text();
      await cache.put(
        cacheKey,
        new Response(text, {
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'public, max-age=3600',
          },
        }),
      );
      const parsed = JSON.parse(text) as { keys?: Array<JsonWebKey & { kid?: string }> };
      return parsed.keys || [];
    };

    let keys = await fetchJwks(false);
    let jwk = keys.find((k) => k.kid === header.kid);
    if (!jwk) {
      keys = await fetchJwks(true);
      jwk = keys.find((k) => k.kid === header.kid);
    }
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

const USER_SELECT_COLS = `id, email, full_name, display_name, username, dob, alt_nickname,
  use_alt_nickname_default, auth_provider, role, city, country,
  avatar_url, bio, interests_json, password_hash, created_at, updated_at, is_active,
  onboarding_completed, preferred_topics_json`;

export async function getSessionUser(request: Request, env: Env): Promise<AuthUser | null> {
  // 1. Check Authorization: Bearer <token> or session cookie (HMAC session token)
  const bearer = extractBearerToken(request) || '';
  const cookies = parseCookieHeader(request.headers.get('Cookie'));
  const token = bearer || cookies[SESSION_COOKIE_NAME] || '';

  if (token) {
    const payload = await verifySessionToken(token, env);
    if (payload) {
      const row = await env.DB.prepare(
        `SELECT ${USER_SELECT_COLS} FROM users WHERE id = ? AND is_active != 0 LIMIT 1`,
      )
        .bind(payload.sub)
        .first<UserDbRow>();
      if (row) return rowToAuthUser(row, 'session');
    }
  }

  // 2. Fallback: Firebase RS256 ID Token in Authorization: Bearer <idToken>
  if (bearer) {
    const fb = await verifyFirebaseIdToken(bearer);
    if (fb) {
      let row = await env.DB.prepare(
        `SELECT ${USER_SELECT_COLS} FROM users WHERE id = ? AND is_active != 0 LIMIT 1`,
      )
        .bind(fb.uid)
        .first<UserDbRow>();

      if (!row && fb.email) {
        row = await env.DB.prepare(
          `SELECT ${USER_SELECT_COLS} FROM users WHERE email = ? AND is_active != 0 LIMIT 1`,
        )
          .bind(fb.email)
          .first<UserDbRow>();
      }

      if (row) return rowToAuthUser(row, 'firebase_jwt');

      // Auto-provision verified Firebase user into D1 users table
      const fallbackEmail = fb.email || `${fb.uid}@firebase.chatfxp.local`;
      const displayName = fb.name || (fb.email ? fb.email.split('@')[0] : 'חבר קהילה');
      const d1Role: 'user' | 'editor' | 'admin' =
        fb.role === 'founder' || fb.role === 'admin' ? 'admin' : 'user';
      await env.DB.prepare(
        `INSERT OR IGNORE INTO users (
           id, email, full_name, display_name, username, auth_provider, role,
           city, country, avatar_url, bio, interests_json, onboarding_completed, preferred_topics_json
         ) VALUES (?, ?, ?, ?, ?, 'google', ?, 'תל אביב-יפו', 'IL', ?, '', '[]', 0, '[]')`,
      )
        .bind(fb.uid, fallbackEmail, displayName, displayName, displayName.slice(0, 40), d1Role, fb.picture)
        .run();

      const created = await env.DB.prepare(
        `SELECT ${USER_SELECT_COLS} FROM users WHERE id = ? LIMIT 1`,
      )
        .bind(fb.uid)
        .first<UserDbRow>();
      if (created) return rowToAuthUser(created, 'firebase_jwt');

      return {
        id: fb.uid,
        email: fallbackEmail,
        full_name: displayName,
        displayName,
        username: displayName.slice(0, 40),
        auth_provider: 'google',
        role: d1Role,
        city: 'תל אביב-יפו',
        country: 'IL',
        avatarUrl: fb.picture,
        bio: '',
        interests: [],
        onboarding_completed: false,
        preferred_topics: [],
        is_active: true,
        authMethod: 'firebase_jwt',
      };
    }
  }

  return null;
}

/**
 * Resolves an admin/editor caller for /api/admin/* & /api/growth/stats routes:
 * 1) Verified Cloudflare Zero Trust Access JWT (`Cf-Access-Jwt-Assertion`)
 * 2) Verified Firebase RS256 Bearer token with founder/admin role
 * 3) Authenticated session user whose D1 role is `admin` or `editor`
 * 4) Local dev fallback header (`X-Dev-Admin-Email`) STRICTLY DISABLED in production (`ENV === 'production'`)
 */
function isAllowlistedAccessAdmin(email: string, env: Env): boolean {
  const normalized = email.trim().toLowerCase();
  if (normalized === FOUNDER_EMAIL) return true;
  const rawList = (env as unknown as Record<string, string | undefined>).ADMIN_EMAILS || '';
  if (!rawList) return false;
  return rawList
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .includes(normalized);
}

export async function requireAdminUser(request: Request, env: Env): Promise<AuthUser | null> {
  const isProduction = (env.ENV as string) === 'production';

  // Tier 1: Cloudflare Zero Trust Access JWT (defense-in-depth: never auto-elevate arbitrary emails)
  const accessJwt = request.headers.get('Cf-Access-Jwt-Assertion');
  if (accessJwt) {
    const verified = await verifyCloudflareAccessJwt(accessJwt, env);
    if (verified) {
      const allowlisted = isAllowlistedAccessAdmin(verified.email, env);
      const existing = await env.DB.prepare(
        `SELECT ${USER_SELECT_COLS} FROM users WHERE email = ? LIMIT 1`,
      )
        .bind(verified.email)
        .first<UserDbRow>();
      if (existing) {
        if (existing.is_active === 0) return null;
        if (existing.role === 'admin' || existing.role === 'editor' || allowlisted) {
          const authUser = rowToAuthUser(existing, 'access_jwt');
          if (allowlisted && authUser.role === 'user') {
            return { ...authUser, role: 'admin' };
          }
          return authUser;
        }
        return null;
      }
      if (!allowlisted) {
        return null;
      }
      const newId = `cf-admin-${crypto.randomUUID().slice(0, 8)}`;
      const displayName = verified.email.split('@')[0];
      await env.DB.prepare(
        `INSERT OR IGNORE INTO users (id, email, display_name, role, city, country, avatar_url, bio, interests_json)
         VALUES (?, ?, ?, 'admin', 'תל אביב-יפו', 'IL', '', 'מנהל מאומת ב-Zero Trust', '[]')`,
      )
        .bind(newId, verified.email, displayName)
        .run();
      return {
        id: newId,
        email: verified.email,
        displayName,
        role: 'admin',
        city: 'תל אביב-יפו',
        country: 'IL',
        avatarUrl: '',
        bio: 'מנהל מאומת ב-Zero Trust',
        interests: [],
        authMethod: 'access_jwt',
      };
    }
  }

  // Tier 2: Verified Firebase RS256 Bearer token (Founder or Admin)
  const bearer = extractBearerToken(request);
  if (bearer) {
    const fb = await verifyFirebaseIdToken(bearer);
    if (fb && fb.emailVerified && (fb.role === 'founder' || fb.role === 'admin')) {
      return {
        id: fb.uid,
        email: fb.email,
        full_name: fb.name || fb.email.split('@')[0],
        displayName: fb.name || fb.email.split('@')[0],
        role: 'admin',
        city: 'תל אביב-יפו',
        country: 'IL',
        avatarUrl: fb.picture,
        bio: '',
        interests: [],
        authMethod: 'firebase_jwt',
      };
    }
  }

  // Tier 3: HMAC session user with admin/editor role in D1
  const sessionUser = await getSessionUser(request, env);
  if (sessionUser && (sessionUser.role === 'admin' || sessionUser.role === 'editor')) {
    return sessionUser;
  }

  // Tier 4: Local dev fallback header — STRICTLY DISABLED when ENV === 'production'
  if (!isProduction) {
    const devEmail = (request.headers.get('X-Dev-Admin-Email') || '').trim().toLowerCase();
    if (devEmail) {
      const existing = await env.DB.prepare(
        `SELECT ${USER_SELECT_COLS} FROM users WHERE email = ? LIMIT 1`,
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
