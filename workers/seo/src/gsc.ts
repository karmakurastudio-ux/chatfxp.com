/**
 * Lightweight, zero-dependency Google Search Console (GSC) API client
 * for `chatfxp-seo` (Cloudflare Workers Free-Tier safe).
 *
 * - Pure Web Crypto RS256 Service Account JWT signing (no npm packages)
 * - Module-scoped OAuth2 token cache (never stored in KV)
 * - Sites API property verification (`sc-domain:` or URL-prefix auto-detection)
 * - Programmatic sitemap submission + warning/error inspection
 * - 28-day Search Analytics (totals, top queries, top pages, searchAppearance/AI surfaces)
 * - Batched URL Inspection on core public preview routes
 * - Compact JSON summary saved once/day to KV (`seo:gsc:daily_report:v1`), zero D1 writes
 */

export interface GscEnv {
  FEED_CACHE: KVNamespace;
  ROOT_DOMAIN?: string;
  GSC_SERVICE_ACCOUNT_JSON?: string;
  GSC_SITE_URL?: string;
  CLOUDFLARE_WORKER_SECRET?: string;
}

export interface ParsedServiceAccount {
  clientEmail: string;
  privateKeyPem: string;
  tokenUri: string;
  projectId: string;
}

export interface GscSiteEntry {
  siteUrl: string;
  permissionLevel: string;
}

export interface GscPropertyVerification {
  verified: boolean;
  siteUrl: string | null;
  permissionLevel: string | null;
  canSubmitSitemap: boolean;
  availableProperties: GscSiteEntry[];
  error?: string;
}

export interface GscSitemapContentStat {
  type: string;
  submitted: number;
  indexed: number;
}

export interface GscSitemapResult {
  sitemapUrl: string;
  submitted: boolean;
  lastSubmitted: string | null;
  lastDownloaded: string | null;
  isPending: boolean;
  warnings: number;
  errors: number;
  contents: GscSitemapContentStat[];
  error?: string;
}

export interface GscMetricRow {
  key: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscOpportunity {
  type: 'low_ctr_high_impressions' | 'striking_distance_page2';
  query: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  suggestion: string;
}

export interface GscAnalyticsSummary {
  dateRange: { startDate: string; endDate: string };
  totals: {
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
  };
  topQueries: GscMetricRow[];
  topPages: GscMetricRow[];
  searchAppearances: GscMetricRow[];
  aiSurfaceAppearances: GscMetricRow[];
  aiSurfaceNote: string;
  opportunities: GscOpportunity[];
  error?: string;
}

export interface GscUrlInspectionSummary {
  url: string;
  verdict: string;
  coverageState: string;
  indexingState: string;
  robotsTxtState: string;
  pageFetchState: string;
  lastCrawlTime: string | null;
  googleCanonical: string | null;
  userCanonical: string | null;
  crawledAs: string | null;
  mobileUsabilityVerdict: string | null;
  richResultsVerdict: string | null;
  error?: string;
}

export interface GscDailyReport {
  version: 1;
  dateKey: string;
  generatedAt: string;
  rootDomain: string;
  property: GscPropertyVerification;
  sitemap: GscSitemapResult | null;
  analytics: GscAnalyticsSummary | null;
  inspections: GscUrlInspectionSummary[];
  aiStudioPromptHint: string;
}

export const KV_GSC_REPORT_KEY = 'seo:gsc:daily_report:v1';
const KV_GSC_REPORT_TTL_SECONDS = 604_800; // 7 days
const GSC_SCOPE = 'https://www.googleapis.com/auth/webmasters';
const DEFAULT_TOKEN_URI = 'https://oauth2.googleapis.com/token';
const GSC_API_BASE = 'https://www.googleapis.com/webmasters/v3';
const GSC_INSPECT_URL = 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect';

let cachedToken: { accessToken: string; expiresAtMs: number; clientEmail: string } | null = null;

function constantTimeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length || ab.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) {
    diff |= ab[i] ^ bb[i];
  }
  return diff === 0;
}

export function isAuthorizedGscRequest(request: Request, env: GscEnv): boolean {
  const secret = (env.CLOUDFLARE_WORKER_SECRET || '').trim();
  if (!secret) return false;
  const auth = (request.headers.get('Authorization') || '').trim();
  if (!auth.startsWith('Bearer ')) return false;
  const token = auth.slice('Bearer '.length).trim();
  return constantTimeEqual(token, secret);
}

export function parseServiceAccount(raw?: string): ParsedServiceAccount | null {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw) as {
      client_email?: string;
      private_key?: string;
      token_uri?: string;
      project_id?: string;
    };
    const clientEmail = typeof parsed.client_email === 'string' ? parsed.client_email.trim() : '';
    const rawKey = typeof parsed.private_key === 'string' ? parsed.private_key : '';
    const privateKeyPem = rawKey.replace(/\\n/g, '\n').trim();
    const tokenUri =
      typeof parsed.token_uri === 'string' && parsed.token_uri.startsWith('https://')
        ? parsed.token_uri.trim()
        : DEFAULT_TOKEN_URI;
    const projectId = typeof parsed.project_id === 'string' ? parsed.project_id.trim() : '';

    if (!clientEmail || !clientEmail.includes('@') || !privateKeyPem.includes('BEGIN PRIVATE KEY')) {
      return null;
    }
    return { clientEmail, privateKeyPem, tokenUri, projectId };
  } catch {
    return null;
  }
}

export function base64UrlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function pemToArrayBuffer(pem: string): ArrayBuffer {
  const cleaned = pem
    .replace(/-----BEGIN [A-Z0-9 ]+-----/g, '')
    .replace(/-----END [A-Z0-9 ]+-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function signServiceAccountJwt(
  sa: ParsedServiceAccount,
  nowSec = Math.floor(Date.now() / 1000),
): Promise<string> {
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: sa.clientEmail,
      scope: GSC_SCOPE,
      aud: sa.tokenUri,
      iat: nowSec,
      exp: nowSec + 3600,
    }),
  );
  const signingInput = `${header}.${payload}`;
  const keyBuf = pemToArrayBuffer(sa.privateKeyPem);
  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    keyBuf,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    new TextEncoder().encode(signingInput),
  );
  return `${signingInput}.${base64UrlEncode(new Uint8Array(sigBuf))}`;
}

export async function getGscAccessToken(sa: ParsedServiceAccount): Promise<string> {
  const now = Date.now();
  if (cachedToken && cachedToken.clientEmail === sa.clientEmail && cachedToken.expiresAtMs > now + 60_000) {
    return cachedToken.accessToken;
  }

  const assertion = await signServiceAccountJwt(sa);
  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion,
  });

  const res = await fetch(sa.tokenUri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    signal: AbortSignal.timeout(5000),
  });

  if (!res.ok) {
    const errText = (await res.text().catch(() => '')).slice(0, 300);
    throw new Error(`GSC OAuth token exchange failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) {
    throw new Error('GSC OAuth token response missing access_token');
  }
  const ttlSec = Math.min(Math.max(Number(data.expires_in) || 3000, 300), 3000);
  cachedToken = {
    accessToken: data.access_token,
    expiresAtMs: now + ttlSec * 1000,
    clientEmail: sa.clientEmail,
  };
  return data.access_token;
}

export function selectGscProperty(
  entries: GscSiteEntry[],
  rootDomain: string,
  overrideSiteUrl?: string,
): GscSiteEntry | null {
  const cleanDomain = rootDomain.trim().toLowerCase().replace(/^www\./, '');
  const override = (overrideSiteUrl || '').trim();

  if (override) {
    const exact = entries.find((e) => e.siteUrl.toLowerCase() === override.toLowerCase());
    if (exact) return exact;
    const slashNorm = override.endsWith('/') ? override.slice(0, -1) : `${override}/`;
    const alt = entries.find((e) => e.siteUrl.toLowerCase() === slashNorm.toLowerCase());
    if (alt) return alt;
    return null;
  }

  const preferredOrder = [
    `sc-domain:${cleanDomain}`,
    `https://${cleanDomain}/`,
    `https://www.${cleanDomain}/`,
    `http://${cleanDomain}/`,
  ];

  for (const candidate of preferredOrder) {
    const found = entries.find((e) => e.siteUrl.toLowerCase() === candidate);
    if (found) return found;
  }

  return entries.find((e) => e.siteUrl.toLowerCase().includes(cleanDomain)) || null;
}

export async function verifyGscProperty(
  accessToken: string,
  rootDomain: string,
  overrideSiteUrl?: string,
): Promise<GscPropertyVerification> {
  try {
    const res = await fetch(`${GSC_API_BASE}/sites`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      const errText = (await res.text().catch(() => '')).slice(0, 300);
      return {
        verified: false,
        siteUrl: null,
        permissionLevel: null,
        canSubmitSitemap: false,
        availableProperties: [],
        error: `GSC sites API failed (${res.status}): ${errText}`,
      };
    }

    const data = (await res.json()) as {
      siteEntry?: Array<{ siteUrl?: string; permissionLevel?: string }>;
    };
    const entries: GscSiteEntry[] = (data.siteEntry || [])
      .filter((s) => typeof s.siteUrl === 'string' && s.siteUrl.length > 0)
      .map((s) => ({
        siteUrl: String(s.siteUrl),
        permissionLevel: String(s.permissionLevel || 'siteUnverifiedUser'),
      }));

    const selected = selectGscProperty(entries, rootDomain, overrideSiteUrl);
    if (!selected) {
      return {
        verified: false,
        siteUrl: null,
        permissionLevel: null,
        canSubmitSitemap: false,
        availableProperties: entries,
        error: overrideSiteUrl
          ? `Configured GSC_SITE_URL "${overrideSiteUrl}" not found in verified properties.`
          : `No verified Search Console property matched "${rootDomain}". Add the service account email in Search Console Settings -> Users and permissions.`,
      };
    }

    const canSubmitSitemap =
      selected.permissionLevel === 'siteOwner' || selected.permissionLevel === 'siteFullUser';
    return {
      verified: selected.permissionLevel !== 'siteUnverifiedUser',
      siteUrl: selected.siteUrl,
      permissionLevel: selected.permissionLevel,
      canSubmitSitemap,
      availableProperties: entries,
    };
  } catch (err) {
    return {
      verified: false,
      siteUrl: null,
      permissionLevel: null,
      canSubmitSitemap: false,
      availableProperties: [],
      error: err instanceof Error ? err.message : 'Unknown sites API error',
    };
  }
}

export function isUrlOnRootDomain(rawUrl: string, rootDomain: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    const cleanRoot = rootDomain.trim().toLowerCase().replace(/^www\./, '');
    return host === cleanRoot || host.endsWith(`.${cleanRoot}`);
  } catch {
    return false;
  }
}

export async function submitAndCheckSitemap(
  accessToken: string,
  siteUrl: string,
  sitemapUrl: string,
  rootDomain: string,
): Promise<GscSitemapResult> {
  if (!isUrlOnRootDomain(sitemapUrl, rootDomain)) {
    return {
      sitemapUrl,
      submitted: false,
      lastSubmitted: null,
      lastDownloaded: null,
      isPending: false,
      warnings: 0,
      errors: 1,
      contents: [],
      error: `Sitemap URL must belong to ${rootDomain}`,
    };
  }

  const endpoint = `${GSC_API_BASE}/sites/${encodeURIComponent(siteUrl)}/sitemaps/${encodeURIComponent(sitemapUrl)}`;
  let submitted = false;
  let submitError: string | undefined;

  try {
    const putRes = await fetch(endpoint, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(5000),
    });
    if (putRes.ok) {
      submitted = true;
    } else {
      const errText = (await putRes.text().catch(() => '')).slice(0, 300);
      submitError = `PUT sitemap failed (${putRes.status}): ${errText}`;
    }
  } catch (err) {
    submitError = err instanceof Error ? err.message : 'Sitemap PUT error';
  }

  try {
    const getRes = await fetch(endpoint, {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!getRes.ok) {
      const errText = (await getRes.text().catch(() => '')).slice(0, 300);
      const result: GscSitemapResult = {
        sitemapUrl,
        submitted,
        lastSubmitted: null,
        lastDownloaded: null,
        isPending: false,
        warnings: 0,
        errors: submitted ? 0 : 1,
        contents: [],
        error: submitError || `GET sitemap status failed (${getRes.status}): ${errText}`,
      };
      console.warn('[gsc_sitemap_warning]', JSON.stringify(result));
      return result;
    }

    const data = (await getRes.json()) as {
      lastSubmitted?: string;
      lastDownloaded?: string;
      isPending?: boolean;
      warnings?: string | number;
      errors?: string | number;
      contents?: Array<{ type?: string; submitted?: string | number; indexed?: string | number }>;
    };

    const warnings = Number(data.warnings ?? 0) || 0;
    const errors = Number(data.errors ?? 0) || 0;
    const contents: GscSitemapContentStat[] = (data.contents || []).map((c) => ({
      type: String(c.type || 'web'),
      submitted: Number(c.submitted ?? 0) || 0,
      indexed: Number(c.indexed ?? 0) || 0,
    }));

    const result: GscSitemapResult = {
      sitemapUrl,
      submitted,
      lastSubmitted: data.lastSubmitted || null,
      lastDownloaded: data.lastDownloaded || null,
      isPending: Boolean(data.isPending),
      warnings,
      errors,
      contents,
      ...(submitError ? { error: submitError } : {}),
    };

    if (!submitted || warnings > 0 || errors > 0) {
      console.warn('[gsc_sitemap_warning]', JSON.stringify(result));
    } else {
      console.log('[gsc_sitemap_ok]', JSON.stringify({ sitemapUrl, lastDownloaded: result.lastDownloaded, contents }));
    }
    return result;
  } catch (err) {
    const result: GscSitemapResult = {
      sitemapUrl,
      submitted,
      lastSubmitted: null,
      lastDownloaded: null,
      isPending: false,
      warnings: 0,
      errors: submitted ? 0 : 1,
      contents: [],
      error: submitError || (err instanceof Error ? err.message : 'Sitemap GET error'),
    };
    console.warn('[gsc_sitemap_warning]', JSON.stringify(result));
    return result;
  }
}

export function computeOpportunities(topQueries: GscMetricRow[]): GscOpportunity[] {
  const out: GscOpportunity[] = [];
  for (const row of topQueries) {
    if (row.impressions >= 30 && row.position <= 10 && row.ctr < 0.03) {
      out.push({
        type: 'low_ctr_high_impressions',
        query: row.key,
        clicks: row.clicks,
        impressions: row.impressions,
        ctr: row.ctr,
        position: row.position,
        suggestion:
          'Top-10 ranking with low CTR (<3%): tighten Hebrew <title> hook, add year/value prop, and sharpen meta description.',
      });
    } else if (row.impressions >= 15 && row.position > 8 && row.position <= 20) {
      out.push({
        type: 'striking_distance_page2',
        query: row.key,
        clicks: row.clicks,
        impressions: row.impressions,
        ctr: row.ctr,
        position: row.position,
        suggestion:
          'Striking-distance query (pos 8–20): add internal links from /topics and expand public preview heading/FAQ coverage.',
      });
    }
  }
  return out.sort((a, b) => b.impressions - a.impressions).slice(0, 15);
}

function roundMetric(val: number, digits = 4): number {
  if (!Number.isFinite(val)) return 0;
  const factor = 10 ** digits;
  return Math.round(val * factor) / factor;
}

interface RawSearchAnalyticsRow {
  keys?: string[];
  clicks?: number;
  impressions?: number;
  ctr?: number;
  position?: number;
}

async function runSearchAnalyticsQuery(
  accessToken: string,
  siteUrl: string,
  body: Record<string, unknown>,
): Promise<{ ok: boolean; rows: RawSearchAnalyticsRow[]; error?: string }> {
  try {
    const res = await fetch(`${GSC_API_BASE}/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      const errText = (await res.text().catch(() => '')).slice(0, 240);
      return { ok: false, rows: [], error: `HTTP ${res.status}: ${errText}` };
    }
    const data = (await res.json()) as { rows?: RawSearchAnalyticsRow[] };
    return { ok: true, rows: Array.isArray(data.rows) ? data.rows : [] };
  } catch (err) {
    return { ok: false, rows: [], error: err instanceof Error ? err.message : 'Analytics query error' };
  }
}

function normalizeRows(rows: RawSearchAnalyticsRow[]): GscMetricRow[] {
  return rows.map((r) => ({
    key: String(r.keys?.[0] || ''),
    clicks: Math.round(Number(r.clicks ?? 0)),
    impressions: Math.round(Number(r.impressions ?? 0)),
    ctr: roundMetric(Number(r.ctr ?? 0), 4),
    position: roundMetric(Number(r.position ?? 0), 2),
  }));
}

export async function fetchGscSearchAnalytics(
  accessToken: string,
  siteUrl: string,
  now = new Date(),
): Promise<GscAnalyticsSummary> {
  // GSC data has a ~2-day processing lag; query trailing 28 days ending today - 2d
  const endDateObj = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 2));
  const startDateObj = new Date(endDateObj.getTime() - 27 * 86_400_000);
  const startDate = startDateObj.toISOString().slice(0, 10);
  const endDate = endDateObj.toISOString().slice(0, 10);

  const basePayload = { startDate, endDate, type: 'web', dataState: 'all' };

  const [totalsRes, queriesRes, pagesRes, appearanceRes] = await Promise.all([
    runSearchAnalyticsQuery(accessToken, siteUrl, { ...basePayload, dimensions: [] }),
    runSearchAnalyticsQuery(accessToken, siteUrl, { ...basePayload, dimensions: ['query'], rowLimit: 30 }),
    runSearchAnalyticsQuery(accessToken, siteUrl, { ...basePayload, dimensions: ['page'], rowLimit: 25 }),
    runSearchAnalyticsQuery(accessToken, siteUrl, { ...basePayload, dimensions: ['searchAppearance'], rowLimit: 25 }),
  ]);

  const tRow = totalsRes.rows[0];
  const totals = {
    clicks: Math.round(Number(tRow?.clicks ?? 0)),
    impressions: Math.round(Number(tRow?.impressions ?? 0)),
    ctr: roundMetric(Number(tRow?.ctr ?? 0), 4),
    position: roundMetric(Number(tRow?.position ?? 0), 2),
  };

  const topQueries = normalizeRows(queriesRes.rows);
  const topPages = normalizeRows(pagesRes.rows);
  const searchAppearances = appearanceRes.ok ? normalizeRows(appearanceRes.rows) : [];
  const aiSurfaceAppearances = searchAppearances.filter((r) => /AI|GENERATIVE|OVERVIEW|SGE/i.test(r.key));

  const aiSurfaceNote =
    aiSurfaceAppearances.length > 0
      ? `Detected ${aiSurfaceAppearances.length} generative AI surface appearance row(s) in Search Analytics.`
      : 'No separate AI_OVERVIEW searchAppearance rows returned by GSC API (Google currently folds most AI Overview clicks/impressions into standard Web totals).';

  const errors = [totalsRes.error, queriesRes.error, pagesRes.error].filter(Boolean);
  return {
    dateRange: { startDate, endDate },
    totals,
    topQueries,
    topPages,
    searchAppearances,
    aiSurfaceAppearances,
    aiSurfaceNote,
    opportunities: computeOpportunities(topQueries),
    ...(errors.length > 0 ? { error: errors.join('; ') } : {}),
  };
}

export async function inspectSingleUrl(
  accessToken: string,
  siteUrl: string,
  inspectionUrl: string,
): Promise<GscUrlInspectionSummary> {
  try {
    const res = await fetch(GSC_INSPECT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inspectionUrl,
        siteUrl,
        languageCode: 'he-IL',
      }),
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      const errText = (await res.text().catch(() => '')).slice(0, 240);
      return {
        url: inspectionUrl,
        verdict: 'ERROR',
        coverageState: 'UNKNOWN',
        indexingState: 'UNKNOWN',
        robotsTxtState: 'UNKNOWN',
        pageFetchState: 'UNKNOWN',
        lastCrawlTime: null,
        googleCanonical: null,
        userCanonical: null,
        crawledAs: null,
        mobileUsabilityVerdict: null,
        richResultsVerdict: null,
        error: `urlInspection failed (${res.status}): ${errText}`,
      };
    }

    const data = (await res.json()) as {
      inspectionResult?: {
        indexStatusResult?: {
          verdict?: string;
          coverageState?: string;
          indexingState?: string;
          robotsTxtState?: string;
          pageFetchState?: string;
          lastCrawlTime?: string;
          googleCanonical?: string;
          userCanonical?: string;
          crawledAs?: string;
        };
        mobileUsabilityResult?: { verdict?: string };
        richResultsResult?: { verdict?: string };
      };
    };

    const idx = data.inspectionResult?.indexStatusResult || {};
    return {
      url: inspectionUrl,
      verdict: idx.verdict || 'VERDICT_UNSPECIFIED',
      coverageState: idx.coverageState || 'UNKNOWN',
      indexingState: idx.indexingState || 'INDEXING_STATE_UNSPECIFIED',
      robotsTxtState: idx.robotsTxtState || 'ROBOTS_TXT_STATE_UNSPECIFIED',
      pageFetchState: idx.pageFetchState || 'PAGE_FETCH_STATE_UNSPECIFIED',
      lastCrawlTime: idx.lastCrawlTime || null,
      googleCanonical: idx.googleCanonical || null,
      userCanonical: idx.userCanonical || null,
      crawledAs: idx.crawledAs || null,
      mobileUsabilityVerdict: data.inspectionResult?.mobileUsabilityResult?.verdict || null,
      richResultsVerdict: data.inspectionResult?.richResultsResult?.verdict || null,
    };
  } catch (err) {
    return {
      url: inspectionUrl,
      verdict: 'ERROR',
      coverageState: 'UNKNOWN',
      indexingState: 'UNKNOWN',
      robotsTxtState: 'UNKNOWN',
      pageFetchState: 'UNKNOWN',
      lastCrawlTime: null,
      googleCanonical: null,
      userCanonical: null,
      crawledAs: null,
      mobileUsabilityVerdict: null,
      richResultsVerdict: null,
      error: err instanceof Error ? err.message : 'urlInspection error',
    };
  }
}

export async function inspectCoreUrls(
  accessToken: string,
  siteUrl: string,
  urls: string[],
): Promise<GscUrlInspectionSummary[]> {
  const uniqueUrls = Array.from(new Set(urls)).slice(0, 10);
  const results: GscUrlInspectionSummary[] = [];
  // Batch 3 at a time to stay comfortably inside Free-Tier CPU & subrequest budgets
  for (let i = 0; i < uniqueUrls.length; i += 3) {
    const batch = uniqueUrls.slice(i, i + 3);
    const settled = await Promise.all(batch.map((u) => inspectSingleUrl(accessToken, siteUrl, u)));
    results.push(...settled);
  }
  return results;
}

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function readCachedGscReport(env: GscEnv): Promise<{
  report: GscDailyReport | null;
  metadata: { dateKey?: string; sha256?: string; generatedAt?: string } | null;
}> {
  try {
    const res = await env.FEED_CACHE.getWithMetadata<{ dateKey?: string; sha256?: string; generatedAt?: string }>(
      KV_GSC_REPORT_KEY,
    );
    if (!res.value) return { report: null, metadata: res.metadata || null };
    return {
      report: JSON.parse(res.value) as GscDailyReport,
      metadata: res.metadata || null,
    };
  } catch {
    return { report: null, metadata: null };
  }
}

export async function runDailyGscSync(
  env: GscEnv,
  coreUrls: string[],
  options?: { submitSitemap?: boolean },
): Promise<{ ok: boolean; skippedKvWrite: boolean; report: GscDailyReport | null; error?: string }> {
  const rootDomain = (env.ROOT_DOMAIN || 'chatfxp.com').trim();
  const sa = parseServiceAccount(env.GSC_SERVICE_ACCOUNT_JSON);
  if (!sa) {
    return {
      ok: false,
      skippedKvWrite: true,
      report: null,
      error: 'GSC_SERVICE_ACCOUNT_JSON secret is not configured or invalid JSON.',
    };
  }

  let accessToken: string;
  try {
    accessToken = await getGscAccessToken(sa);
  } catch (err) {
    return {
      ok: false,
      skippedKvWrite: true,
      report: null,
      error: err instanceof Error ? err.message : 'Failed to authenticate with Google OAuth2.',
    };
  }

  const property = await verifyGscProperty(accessToken, rootDomain, env.GSC_SITE_URL);
  const now = new Date();
  const dateKey = now.toISOString().slice(0, 10);
  const generatedAt = now.toISOString();

  let sitemap: GscSitemapResult | null = null;
  let analytics: GscAnalyticsSummary | null = null;
  let inspections: GscUrlInspectionSummary[] = [];

  if (property.verified && property.siteUrl) {
    const sitemapUrl = `https://${rootDomain}/sitemap.xml`;
    const shouldSubmit = options?.submitSitemap !== false && property.canSubmitSitemap;

    const [sitemapRes, analyticsRes, inspectionsRes] = await Promise.all([
      shouldSubmit
        ? submitAndCheckSitemap(accessToken, property.siteUrl, sitemapUrl, rootDomain)
        : Promise.resolve(null),
      fetchGscSearchAnalytics(accessToken, property.siteUrl, now),
      inspectCoreUrls(accessToken, property.siteUrl, coreUrls),
    ]);
    sitemap = sitemapRes;
    analytics = analyticsRes;
    inspections = inspectionsRes;
  }

  const report: GscDailyReport = {
    version: 1,
    dateKey,
    generatedAt,
    rootDomain,
    property,
    sitemap,
    analytics,
    inspections,
    aiStudioPromptHint:
      'Paste this JSON into Google AI Studio and ask it to suggest higher-CTR Hebrew <title> tags, meta descriptions, and internal links for any low_ctr_high_impressions or striking_distance_page2 queries, plus fixes for any URL with verdict !== "PASS".',
  };

  const hashPayload = JSON.stringify({
    dateKey: report.dateKey,
    property: report.property,
    sitemap: report.sitemap,
    analytics: report.analytics,
    inspections: report.inspections,
  });
  const contentHash = await sha256Hex(hashPayload);

  const existing = await env.FEED_CACHE.getWithMetadata<{ dateKey?: string; sha256?: string }>(KV_GSC_REPORT_KEY);
  if (existing.metadata?.sha256 === contentHash && existing.value) {
    return { ok: property.verified, skippedKvWrite: true, report };
  }

  await env.FEED_CACHE.put(KV_GSC_REPORT_KEY, JSON.stringify(report), {
    expirationTtl: KV_GSC_REPORT_TTL_SECONDS,
    metadata: { dateKey, sha256: contentHash, generatedAt },
  });

  return { ok: property.verified, skippedKvWrite: false, report };
}
