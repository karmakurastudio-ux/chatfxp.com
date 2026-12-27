import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { PublicHomePage } from '../components/PublicHomePage.tsx';
import {
  CLEAN_PUBLIC_PAGES,
  PUBLIC_THREADS,
  findCleanPublicPage,
  findPublicThreadBySlug,
} from '../data/publicGrowthCatalog.ts';
import {
  APPROVED_PUBLIC_POSTS,
  PUBLIC_HOME_META,
  PUBLIC_HOME_SECTIONS,
  PUBLIC_SECTION_IDS,
} from '../data/publicHomeData.ts';
import {
  getSeoImagesForSubsite,
  SEO_ARTICLE_ENTRIES,
  SEO_IMAGE_CATALOG,
  SEO_SUBSITES,
} from '../data/seoCatalog.ts';
import {
  getPublicLiveSnapshotSync,
  serializeSnapshotForHtml,
} from './publicLiveCache.ts';

export const FIREBASE_PROJECT_ID = 'rosy-bonbon-bvc14';
export const FOUNDER_EMAIL = 'karmakurastudio@gmail.com';
const GOOGLE_X509_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

export type ServerRole = 'founder' | 'admin' | 'sub_admin' | 'system_user' | 'user';

export interface VerifiedActor {
  uid: string;
  email: string;
  emailVerified: boolean;
  role: ServerRole;
  assignedSubsites: string[];
}

export type TokenVerifierFn = (token: string) => Promise<VerifiedActor | null>;

export interface AuthenticatedRequest extends Request {
  actor?: VerifiedActor;
}

interface CertCache {
  certs: Record<string, string>;
  expiresAt: number;
}

let certCache: CertCache | null = null;

function base64UrlDecodeToBuffer(segment: string): Buffer {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (segment.length % 4)) % 4);
  return Buffer.from(padded, 'base64');
}

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (certCache && certCache.expiresAt > now) {
    return certCache.certs;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(GOOGLE_X509_CERTS_URL, { signal: controller.signal });
    if (!res.ok) throw new Error(`Cert fetch failed: ${res.status}`);
    const certs = (await res.json()) as Record<string, string>;
    const cc = res.headers.get('cache-control') || '';
    const maxAgeMatch = cc.match(/max-age=(\d+)/i);
    const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600_000;
    certCache = { certs, expiresAt: now + Math.max(60_000, maxAgeMs) };
    return certs;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Cryptographically verifies a Firebase Auth RS256 ID Token against Google's x509 public certs.
 * Zero firebase-admin IAM calls; strictly rejects unsigned, forged, expired, or wrong-audience tokens.
 */
export async function verifyFirebaseIdToken(rawToken: string): Promise<VerifiedActor | null> {
  if (!rawToken || rawToken.length > 8192) return null;
  const parts = rawToken.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(base64UrlDecodeToBuffer(parts[0]).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    if (header.alg !== 'RS256' || !header.kid) return null;

    const payload = JSON.parse(base64UrlDecodeToBuffer(parts[1]).toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
      role?: string;
      assignedSubsites?: unknown;
    };

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
    if (!payload.sub || typeof payload.sub !== 'string' || payload.sub.length > 128) return null;
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
    if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;
    if (payload.email_verified !== true) return null;

    const certs = await getGooglePublicCerts();
    const pem = certs[header.kid];
    if (!pem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const sigBuf = base64UrlDecodeToBuffer(parts[2]);
    const valid = verifier.verify(pem, sigBuf);
    if (!valid) return null;

    const email = typeof payload.email === 'string' ? payload.email.toLowerCase().trim() : '';
    const isFounderEmail = email === FOUNDER_EMAIL;
    const role: ServerRole = isFounderEmail
      ? 'founder'
      : payload.role === 'admin' || payload.role === 'sub_admin' || payload.role === 'system_user'
        ? payload.role
        : 'user';

    const assignedSubsites = Array.isArray(payload.assignedSubsites)
      ? payload.assignedSubsites.filter((x): x is string => typeof x === 'string' && x.length <= 32)
      : [];

    return {
      uid: payload.sub,
      email,
      emailVerified: true,
      role,
      assignedSubsites,
    };
  } catch {
    return null;
  }
}

export function extractBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || typeof auth !== 'string') return null;
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  return token.length > 0 ? token : null;
}

export function createRoleGuards(verifier: TokenVerifierFn) {
  const requireAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ ok: false, error: 'נדרש אימות Google מאומת.' });
      return;
    }
    const actor = await verifier(token);
    if (!actor) {
      res.status(401).json({ ok: false, error: 'אסימון אימות אינו תקף או שפג תוקפו.' });
      return;
    }
    req.actor = actor;
    next();
  };

  const requireRoles = (allowed: readonly ServerRole[]) => {
    return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      await requireAuth(req, res, () => {
        if (!req.actor || !allowed.includes(req.actor.role)) {
          res.status(403).json({ ok: false, error: 'אין הרשאה לבצע פעולה זו.' });
          return;
        }
        next();
      });
    };
  };

  return {
    requireAuth,
    requireRoles,
    requireFounder: requireRoles(['founder']),
    requireAdminOrFounder: requireRoles(['founder', 'admin']),
    requireFounderOrSystem: requireRoles(['founder', 'system_user']),
    requireAnyModerator: requireRoles(['founder', 'admin', 'sub_admin']),
  };
}

// ============================================================================
// Partner /go/:slug Internal Affiliate Redirect Store (Adblock-Resilient)
// ============================================================================

export interface PartnerGoEntry {
  slug: string;
  partnerName: string;
  destinationUrl: string;
  trackingId: string;
  fallbackUrl: string;
  isPaused: boolean;
  expiresAtIso?: string;
  clicksCount: number;
}

const DEFAULT_PARTNER_LINKS: Record<string, PartnerGoEntry> = {
  'ksp-hardware': {
    slug: 'ksp-hardware',
    partnerName: 'KSP חומרה וגיימינג',
    destinationUrl: 'https://ksp.co.il/',
    trackingId: 'chatfxp_s51',
    fallbackUrl: 'https://chatfxp.com/?subsite=sector51',
    isPaused: false,
    clicksCount: 0,
  },
  'travel-gear': {
    slug: 'travel-gear',
    partnerName: 'ציוד לטיול הגדול',
    destinationUrl: 'https://chatfxp.com/?subsite=partners',
    trackingId: 'chatfxp_partners',
    fallbackUrl: 'https://chatfxp.com/?subsite=partners',
    isPaused: false,
    clicksCount: 0,
  },
  'student-prep': {
    slug: 'student-prep',
    partnerName: 'מכינת בגרויות וסטודנטים',
    destinationUrl: 'https://chatfxp.com/?subsite=schoolsux',
    trackingId: 'chatfxp_edu',
    fallbackUrl: 'https://chatfxp.com/?subsite=schoolsux',
    isPaused: false,
    clicksCount: 0,
  },
};

export function createPartnerStore() {
  const store = new Map<string, PartnerGoEntry>(Object.entries(DEFAULT_PARTNER_LINKS));

  const isSafeHttpUrl = (raw: string): boolean => {
    try {
      const u = new URL(raw);
      return u.protocol === 'https:' || u.protocol === 'http:';
    } catch {
      return false;
    }
  };

  const upsert = (entry: Omit<PartnerGoEntry, 'clicksCount'> & { clicksCount?: number }): boolean => {
    const cleanSlug = entry.slug.trim().toLowerCase();
    if (!/^[a-z0-9-]{2,64}$/.test(cleanSlug)) return false;
    if (!isSafeHttpUrl(entry.destinationUrl)) return false;
    const fallback = entry.fallbackUrl && isSafeHttpUrl(entry.fallbackUrl)
      ? entry.fallbackUrl
      : 'https://chatfxp.com/';
    const prev = store.get(cleanSlug);
    store.set(cleanSlug, {
      slug: cleanSlug,
      partnerName: entry.partnerName.trim().slice(0, 80) || cleanSlug,
      destinationUrl: entry.destinationUrl.trim(),
      trackingId: (entry.trackingId || '').trim().slice(0, 120),
      fallbackUrl: fallback,
      isPaused: Boolean(entry.isPaused),
      expiresAtIso: entry.expiresAtIso?.trim().slice(0, 40) || undefined,
      clicksCount: typeof entry.clicksCount === 'number' ? entry.clicksCount : prev?.clicksCount || 0,
    });
    return true;
  };

  const resolveRedirectUrl = (slug: string): string | null => {
    const cleanSlug = slug.trim().toLowerCase();
    const entry = store.get(cleanSlug);
    if (!entry) return null;

    const isExpired =
      Boolean(entry.expiresAtIso) &&
      !Number.isNaN(Date.parse(entry.expiresAtIso!)) &&
      Date.parse(entry.expiresAtIso!) < Date.now();

    if (entry.isPaused || isExpired) {
      return entry.fallbackUrl || 'https://chatfxp.com/';
    }

    entry.clicksCount += 1;
    try {
      const target = new URL(entry.destinationUrl);
      if (entry.trackingId) {
        target.searchParams.set('ref', entry.trackingId);
      }
      return target.toString();
    } catch {
      return entry.fallbackUrl || 'https://chatfxp.com/';
    }
  };

  const listAll = (): PartnerGoEntry[] => Array.from(store.values());

  return { upsert, resolveRedirectUrl, listAll };
}

// ============================================================================
// Multi-Engine Hebrew RTL SEO: Split XML Sitemaps, Robots.txt & SSR Meta Injection
// ============================================================================

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function buildMultiEngineRobotsTxt(origin: string): string {
  const sharedRules = [
    'Allow: /',
    'Allow: /images/',
    'Disallow: /api/auth/',
    'Disallow: /api/admin/',
    'Disallow: /api/users/',
    'Disallow: /api/my-data/',
    'Disallow: /api/messages',
    'Disallow: /api/friendships',
    'Disallow: /api/profile',
    'Disallow: /api/moderation/',
    'Disallow: /api/push/',
    'Disallow: /api/upload',
    'Disallow: /api/cron/',
    'Disallow: /api/cloudflare/',
    'Disallow: /admin',
    'Disallow: /governance',
    'Disallow: /my-data',
    'Disallow: /settings',
    'Disallow: /inbox',
    'Disallow: /profile',
    'Disallow: /dating',
    'Disallow: /shlish',
    'Disallow: /babylee',
    'Disallow: /girls',
    'Disallow: /schoolsux',
    'Disallow: /*?q=',
    'Disallow: /*&q=',
    'Disallow: /*?subsite=dating',
    'Disallow: /*?subsite=shlish',
    'Disallow: /*?subsite=babylee',
    'Disallow: /*?subsite=girls',
    'Disallow: /*?subsite=schoolsux',
  ];
  return [
    '# chatfxp.com — Search Discovery & Privacy Crawl Policy',
    '# Identical private, dating, girls-only, and teen disallow rules for EVERY crawler group.',
    '',
    'User-agent: *',
    ...sharedRules,
    '',
    'User-agent: Googlebot',
    ...sharedRules,
    '',
    'User-agent: Bingbot',
    ...sharedRules,
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    `Sitemap: ${origin}/sitemap-forums.xml`,
    `Sitemap: ${origin}/sitemap-articles.xml`,
    `Sitemap: ${origin}/sitemap-media.xml`,
  ].join('\n');
}

export function buildLlmsTxt(origin: string): string {
  const excludedIds = new Set(['dating', 'shlish', 'babylee', 'girls', 'schoolsux']);
  const pageLines = CLEAN_PUBLIC_PAGES.map(
    (page) => `- [${page.titleHe}](${origin}${page.path}): ${page.descriptionHe}`,
  );
  const hubLines = SEO_SUBSITES.filter((sub) => !excludedIds.has(sub.id)).map(
    (sub) => `- [${sub.pageTitle}](${origin}${sub.id === 'forum' ? '/forum' : sub.id === 'news' ? '/news' : sub.id === 'nightlife' ? '/nightlife' : sub.id === 'partners' ? '/travel' : `/?subsite=${sub.id}`}): ${sub.metaDescription}`,
  );
  return [
    '# chatfxp.com — פורטל הקהילות הישראלי (Israeli Community Portal)',
    '',
    '> chatfxp.com is an independent Hebrew RTL community portal offering open public forums, curated Israeli news links, nightlife guides, travel partner guides, and weekly Shabbat times. Private messages, dating, girls-only rooms, and teen areas are never indexed.',
    '',
    '## Clean Public Pages',
    ...pageLines,
    '',
    '## Public Discovery & Feeds',
    `- [Full Index](${origin}/llms-full.txt): Extended Hebrew directory of public hubs and threads.`,
    `- [RSS Feed](${origin}/rss.xml): Community articles and portal updates in Hebrew.`,
    `- [XML Sitemap Index](${origin}/sitemap.xml): Master sitemap referencing public pages and threads.`,
    '',
    '## Public Community Verticals',
    ...hubLines,
    '',
    '## Optional & Policy',
    `- [AI Crawler Policy](${origin}/ai.txt): Citation, attribution, and public indexing guidelines.`,
    `- [Robots Policy](${origin}/robots.txt): Uniform crawler directives excluding private, dating, and teen paths.`,
  ].join('\n');
}

export function buildLlmsFullTxt(origin: string): string {
  const hubBlocks = SEO_SUBSITES.map(
    (sub) =>
      `### ${sub.pageTitle}\n- URL: ${origin}/?subsite=${sub.id}\n- Subdomain: https://${sub.subdomain}\n- Summary: ${sub.metaDescription}\n- Update Cadence: ${sub.changefreq}`,
  );
  const articleBlocks = SEO_ARTICLE_ENTRIES.slice(0, 20).map(
    (a) => `- [${a.title}](${origin}/?subsite=${a.subsite}&article=${a.id}) (${a.category}): ${a.summary}`,
  );
  return [
    '# chatfxp.com — Complete Portal Documentation for AI & Search Engines',
    '',
    `Canonical Origin: ${origin}`,
    'Primary Language: Hebrew (he-IL, RTL), with bilingual Hebrew/English technical & global traveler support.',
    'Target Audience: Israeli internet users, students, soldiers, tech enthusiasts, travelers worldwide (Thailand, Europe, Asia, Americas), creators, and local communities.',
    '',
    '## Key Platform Capabilities',
    '1. Unified Single Sign-On across all 19 hubs with unique @handle protection and customizable public profiles.',
    '2. Live multi-room community chat and direct messaging synchronized with active topical hubs.',
    '3. Resilient live media experience: Hebrew standup comedy, Israeli DJ mixes, podcasts, and verified YouTube/Spotify embeds.',
    '4. Real-time Israel & Global Pulse: weather, flight/naval/ISS/SpaceX trackers, live Israeli RSS news, and market quotes.',
    '5. International privacy & safety compliance (GDPR/CCPA/COPPA): self-service data export, consent toggles, and instant account deletion.',
    '',
    '## All 19 Community Hubs',
    ...hubBlocks,
    '',
    '## Featured Community Articles & Guides',
    ...articleBlocks,
    '',
    '## Frequently Asked Questions (FAQ)',
    '- **מה זה chatfxp.com?** פורטל קהילות ישראלי מאוחד בעברית הכולל 19 מתחמים: פורומים, צ׳אט חי, דרושים, שותפים לטיולים, חיי לילה, יד שנייה, במה ויצירה, היכרויות, חומרה וחדשות.',
    '- **האם השימוש בפורטל חינמי?** כן, הגלישה, ההרשמה, הצ׳אט, פתיחת פרופיל אישי ושיתוף תכנים זמינים בחינם.',
    '- **איך פותחים פרופיל ציבורי ומשתפים אותו?** בלשונית "אתה" או בסטודיו הפרופיל ניתן לבחור אווטאר, לוגו, ציטוט ובאנר אישי, לצפות ב״איך אחרים רואים אותי״ ולהעתיק קישור שיתוף.',
  ].join('\n');
}

export function buildAiTxt(origin: string): string {
  return [
    '# ai.txt — AI Discovery & Attribution Policy for chatfxp.com',
    `Site: ${origin}`,
    `LLMs-Txt: ${origin}/llms.txt`,
    `LLMs-Full-Txt: ${origin}/llms-full.txt`,
    `Sitemap: ${origin}/sitemap.xml`,
    'Language: he-IL, en-US',
    'Public-Indexing: allow',
    'AI-Search-Citation: allow',
    'Attribution-Required: yes',
    'Private-Paths: /api/, /admin, /governance, /my-data, /settings',
  ].join('\n');
}

export function buildSitemapIndexXml(origin: string): string {
  const todayIso = new Date().toISOString().split('T')[0];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    '  <sitemap>',
    `    <loc>${escapeXml(`${origin}/sitemap-forums.xml`)}</loc>`,
    `    <lastmod>${todayIso}</lastmod>`,
    '  </sitemap>',
    '  <sitemap>',
    `    <loc>${escapeXml(`${origin}/sitemap-articles.xml`)}</loc>`,
    `    <lastmod>${todayIso}</lastmod>`,
    '  </sitemap>',
    '  <sitemap>',
    `    <loc>${escapeXml(`${origin}/sitemap-media.xml`)}</loc>`,
    `    <lastmod>${todayIso}</lastmod>`,
    '  </sitemap>',
    '</sitemapindex>',
  ].join('\n');
}

export function buildForumsSitemapXml(origin: string): string {
  const blocks = CLEAN_PUBLIC_PAGES.map((page) =>
    [
      '  <url>',
      `    <loc>${escapeXml(`${origin}${page.path}`)}</loc>`,
      `    <lastmod>${page.lastmodIso}</lastmod>`,
      `    <changefreq>${page.changefreq}</changefreq>`,
      `    <priority>${page.priority}</priority>`,
      '    <image:image>',
      `      <image:loc>${escapeXml(`${origin}${page.ogImageJpg}`)}</image:loc>`,
      `      <image:title>${escapeXml(page.titleHe)}</image:title>`,
      `      <image:caption>${escapeXml(page.descriptionHe)}</image:caption>`,
      '    </image:image>',
      '  </url>',
    ].join('\n'),
  );

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...blocks,
    '</urlset>',
  ].join('\n');
}

export function buildArticlesSitemapXml(origin: string): string {
  const blocks = PUBLIC_THREADS.map((thread) =>
    [
      '  <url>',
      `    <loc>${escapeXml(`${origin}/threads/${thread.slug}`)}</loc>`,
      `    <lastmod>${thread.lastmodIso}</lastmod>`,
      '    <changefreq>daily</changefreq>',
      '    <priority>0.85</priority>',
      '    <image:image>',
      `      <image:loc>${escapeXml(`${origin}${thread.ogImageJpg}`)}</image:loc>`,
      `      <image:title>${escapeXml(thread.titleHe)}</image:title>`,
      `      <image:caption>${escapeXml(thread.metaDescriptionHe)}</image:caption>`,
      '    </image:image>',
      '  </url>',
    ].join('\n'),
  );

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...blocks,
    '</urlset>',
  ].join('\n');
}

export function buildMediaSitemapXml(origin: string): string {
  const todayIso = new Date().toISOString().split('T')[0];
  const mediaSubsites = ['nightlife', 'meme', 'stage', 'forum', 'sector51'] as const;
  const blocks = mediaSubsites.map((subId) => {
    const imgs = getSeoImagesForSubsite(subId);
    return [
      '  <url>',
      `    <loc>${escapeXml(`${origin}/?subsite=${subId}&media=1`)}</loc>`,
      `    <lastmod>${todayIso}</lastmod>`,
      '    <changefreq>daily</changefreq>',
      '    <priority>0.75</priority>',
      ...imgs.map((img) =>
        [
          '    <image:image>',
          `      <image:loc>${escapeXml(`${origin}${img.path}`)}</image:loc>`,
          `      <image:title>${escapeXml(img.title)}</image:title>`,
          `      <image:caption>${escapeXml(img.caption)}</image:caption>`,
          '    </image:image>',
        ].join('\n'),
      ),
      '  </url>',
    ].join('\n');
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...blocks,
    '</urlset>',
  ].join('\n');
}

/**
 * Injects route-aware Hebrew RTL SEO metadata, WhatsApp/Telegram RTL OpenGraph tags (og:locale="he_IL"),
 * canonical URL, structured JSON-LD (DiscussionForumPosting, NewsArticle, VideoObject, MusicRecording),
 * and semantic crawlable HTML summary into initial HTML before hydration.
 */
export function injectHebrewSeoIntoHtml(rawHtml: string, req: Request, origin: string): string {
  const subsiteParam = typeof req.query.subsite === 'string' ? req.query.subsite.trim().toLowerCase() : '';
  const articleParam = typeof req.query.article === 'string' ? req.query.article.trim() : '';
  const searchQueryParam = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const reqPathRaw = (req.path || '/').toLowerCase().replace(/\/+$/, '') || '/';
  const reqPath = reqPathRaw === '/index.html' ? '/' : reqPathRaw;

  const noindexSubsites = new Set(['dating', 'shlish', 'babylee', 'girls', 'schoolsux']);
  const isPrivateRoute =
    reqPath.startsWith('/admin') ||
    reqPath.startsWith('/governance') ||
    reqPath.startsWith('/my-data') ||
    reqPath.startsWith('/settings') ||
    reqPath.startsWith('/inbox') ||
    reqPath.startsWith('/profile') ||
    reqPath.startsWith('/dating') ||
    reqPath.startsWith('/shlish') ||
    reqPath.startsWith('/babylee') ||
    reqPath.startsWith('/girls') ||
    reqPath.startsWith('/schoolsux') ||
    Boolean(searchQueryParam) ||
    noindexSubsites.has(subsiteParam);

  const threadSlugMatch = reqPath.startsWith('/threads/')
    ? reqPath.slice('/threads/'.length)
    : null;
  const matchedThread = findPublicThreadBySlug(threadSlugMatch);
  const matchedCleanPage = findCleanPublicPage(reqPath);

  const matchedPublicSection =
    subsiteParam && PUBLIC_SECTION_IDS.has(subsiteParam)
      ? PUBLIC_HOME_SECTIONS.find((s) => s.id === subsiteParam)
      : undefined;
  const matchedApprovedPost = articleParam
    ? APPROVED_PUBLIC_POSTS.find((p) => p.id === articleParam)
    : undefined;
  const matchedSubsite = SEO_SUBSITES.find((s) => s.id === subsiteParam);
  const matchedArticle = articleParam
    ? SEO_ARTICLE_ENTRIES.find((a) => a.id === articleParam)
    : undefined;

  const pageTitle = matchedThread
    ? `${matchedThread.titleHe} | chatfxp`
    : matchedCleanPage
      ? matchedCleanPage.titleHe
      : matchedApprovedPost
        ? `${matchedApprovedPost.titleHe} | chatfxp`
        : matchedArticle
          ? `${matchedArticle.title} | chatfxp`
          : matchedPublicSection && matchedPublicSection.id !== 'forum'
            ? `${matchedPublicSection.titleHe} | chatfxp`
            : matchedSubsite && matchedSubsite.id !== 'forum'
              ? matchedSubsite.pageTitle
              : PUBLIC_HOME_META.title;

  const pageDescription = matchedThread
    ? matchedThread.metaDescriptionHe
    : matchedCleanPage
      ? matchedCleanPage.descriptionHe
      : matchedApprovedPost
        ? matchedApprovedPost.excerptHe
        : matchedArticle
          ? matchedArticle.summary
          : matchedPublicSection && matchedPublicSection.id !== 'forum'
            ? matchedPublicSection.descriptionHe
            : matchedSubsite && matchedSubsite.id !== 'forum'
              ? matchedSubsite.metaDescription
              : PUBLIC_HOME_META.description;

  const canonicalUrl = matchedThread
    ? `${origin}/threads/${matchedThread.slug}`
    : matchedCleanPage
      ? `${origin}${matchedCleanPage.path}`
      : matchedApprovedPost
        ? `${origin}${matchedApprovedPost.href}`
        : matchedArticle
          ? `${origin}/?subsite=${matchedArticle.subsite}&article=${matchedArticle.id}`
          : matchedPublicSection && matchedPublicSection.id !== 'forum'
            ? `${origin}${matchedPublicSection.href}`
            : matchedSubsite && matchedSubsite.id !== 'forum'
              ? `${origin}/?subsite=${matchedSubsite.id}`
              : `${origin}/`;

  const primaryImg =
    (matchedSubsite ? getSeoImagesForSubsite(matchedSubsite.id)[0] : undefined) ||
    SEO_IMAGE_CATALOG[0];
  const imagePath = matchedThread
    ? matchedThread.ogImageJpg
    : matchedCleanPage
      ? matchedCleanPage.ogImageJpg
      : primaryImg?.path || '/images/portal_hero_tech.jpg';
  const imageUrl = `${origin}${imagePath}`;
  const ogType = matchedThread || matchedApprovedPost || matchedArticle ? 'article' : 'website';

  const jsonLdGraph: Record<string, unknown>[] = [];

  if (!isPrivateRoute) {
    if (matchedArticle) {
      jsonLdGraph.push({
        '@type': 'DiscussionForumPosting',
        '@id': `${canonicalUrl}#posting`,
        url: canonicalUrl,
        headline: matchedArticle.title,
        text: matchedArticle.summary,
        inLanguage: 'he-IL',
        image: imageUrl,
        author: {
          '@type': 'Organization',
          name: 'קהילת chatfxp.com',
        },
        publisher: {
          '@type': 'Organization',
          '@id': `${origin}/#organization`,
          name: 'chatfxp.com',
          url: `${origin}/`,
        },
      });
    } else if (matchedSubsite && matchedSubsite.id !== 'forum') {
      jsonLdGraph.push({
        '@type': 'CollectionPage',
        '@id': `${canonicalUrl}#page`,
        url: canonicalUrl,
        name: pageTitle,
        description: pageDescription,
        inLanguage: 'he-IL',
        image: imageUrl,
        isPartOf: {
          '@type': 'WebSite',
          '@id': `${origin}/#website`,
        },
      });
    }

    if (matchedSubsite && matchedSubsite.id !== 'forum') {
      const breadcrumbItems: Record<string, unknown>[] = [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'ראשי · chatfxp',
          item: `${origin}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: matchedSubsite.pageTitle.split('|')[0].trim(),
          item: `${origin}/?subsite=${matchedSubsite.id}`,
        },
      ];
      if (matchedArticle) {
        breadcrumbItems.push({
          '@type': 'ListItem',
          position: 3,
          name: matchedArticle.title,
          item: canonicalUrl,
        });
      }
      jsonLdGraph.push({
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbItems,
      });
    }
  }

  const ldJsonScript =
    jsonLdGraph.length > 0
      ? `<script id="cfxp-ssr-ldjson" type="application/ld+json">${JSON.stringify({
          '@context': 'https://schema.org',
          '@graph': jsonLdGraph,
        }).replace(/</g, '\\u003c')}</script>`
      : '';

  const robotsContent = isPrivateRoute
    ? 'noindex, nofollow, noarchive'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  let html = rawHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(pageTitle)}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta name="description" content="${escapeHtmlAttr(pageDescription)}" />`,
  );
  html = html.replace(
    /<meta\s+name="robots"[\s\S]*?\/>/i,
    `<meta name="robots" content="${robotsContent}" />`,
  );
  html = html.replace(
    /<meta\s+name="googlebot"[\s\S]*?\/>/i,
    `<meta name="googlebot" content="${robotsContent}" />`,
  );
  html = html.replace(
    /<link\s+rel="canonical"[\s\S]*?\/>/i,
    `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:type"[\s\S]*?\/>/i,
    `<meta property="og:type" content="${ogType}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:url"[\s\S]*?\/>/i,
    `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/i,
    `<meta property="og:title" content="${escapeHtmlAttr(pageTitle)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/i,
    `<meta property="og:description" content="${escapeHtmlAttr(pageDescription)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:image"[\s\S]*?\/>/i,
    `<meta property="og:image" content="${escapeHtmlAttr(imageUrl)}" />`,
  );
  html = html.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
    `<meta name="twitter:title" content="${escapeHtmlAttr(pageTitle)}" />`,
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
    `<meta name="twitter:description" content="${escapeHtmlAttr(pageDescription)}" />`,
  );
  html = html.replace(
    /<meta\s+name="twitter:image"[\s\S]*?\/>/i,
    `<meta name="twitter:image" content="${escapeHtmlAttr(imageUrl)}" />`,
  );
  if (ldJsonScript) {
    html = html.replace('</head>', `    ${ldJsonScript}\n  </head>`);
  }

  const authParam = typeof req.query.auth === 'string' ? req.query.auth.trim().toLowerCase() : '';
  const shouldServerRenderPublicPage =
    !isPrivateRoute &&
    (Boolean(matchedCleanPage) || Boolean(matchedThread)) &&
    authParam !== 'signin' &&
    authParam !== 'signup';

  if (shouldServerRenderPublicPage) {
    const liveSnapshot = getPublicLiveSnapshotSync();
    const ssrMarkup = renderToString(
      createElement(PublicHomePage, {
        activePath: reqPath,
        selectedSectionId: matchedPublicSection?.id || null,
        selectedPostId: matchedApprovedPost?.id || null,
        liveNewsItems: liveSnapshot.newsItems,
        liveShabbat: liveSnapshot.shabbat,
      }),
    );
    const snapshotScript = `<script id="cfxp-ssr-snapshot" type="application/json">${serializeSnapshotForHtml(liveSnapshot)}</script>`;
    html = html.replace('</head>', `    ${snapshotScript}\n  </head>`);
    html = html.replace('<div id="root"></div>', `<div id="root">${ssrMarkup}</div>`);
  }

  return html;
}
