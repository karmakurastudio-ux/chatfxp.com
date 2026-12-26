/**
 * Autonomous, Free-Tier-safe self-improving SEO loop for `chatfxp-seo`.
 *
 * - Zero D1 writes (all state stored in 2 compact KV keys in FEED_CACHE)
 * - Zero AI calls per crawl (edge reads `seo:auto:overrides:v1` with 60s isolate cache)
 * - Strict weekly Workers AI cap (<= 4-5 pages/week, llama-3.1-8b-instruct-fp8-fast, ~4-6 Neurons/call)
 * - 14-21 day Self-QA & automatic rollback if CTR/impressions/position degrade
 * - Rolling audit log + structural issues list ready for Google AI Studio
 */

import type { GscDailyReport, GscEnv, GscMetricRow, GscUrlInspectionSummary } from './gsc';
import { readCachedGscReport, runDailyGscSync } from './gsc';

export interface SeoAutoEnv extends GscEnv {
  AI?: {
    run(model: string, input: Record<string, unknown>): Promise<unknown>;
  };
  AI_MODEL?: string;
}

export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface SeoOverrideContent {
  title: string;
  description: string;
  introHe: string;
  faq: SeoFaqItem[];
}

export type SeoCandidateReason =
  | 'low_ctr_high_impressions'
  | 'crawled_not_indexed_or_thin'
  | 'structured_or_indexing_error';

export type SeoOverrideStatus = 'active' | 'kept' | 'rolled_back';
export type SeoEvaluationOutcome = 'pending' | 'improved_kept' | 'degraded_rolled_back' | 'neutral_kept';

export interface SeoOverrideRecord {
  path: string;
  status: SeoOverrideStatus;
  reason: SeoCandidateReason;
  changedAt: string;
  evaluatedAt: string | null;
  evaluationOutcome: SeoEvaluationOutcome;
  baselineCtr: number;
  baselinePosition: number;
  baselineImpressions: number;
  baselineClicks: number;
  latestCtr?: number;
  latestPosition?: number;
  latestImpressions?: number;
  latestClicks?: number;
  override: SeoOverrideContent;
  previousOverride: SeoOverrideContent | null;
  model: string;
  estNeurons: number;
}

export interface SeoOverridesMap {
  version: 1;
  updatedAt: string;
  overrides: Record<string, SeoOverrideRecord>;
}

export interface SeoStructuralIssue {
  path: string;
  url: string;
  issueType:
    | 'canonical_mismatch'
    | 'robots_blocked'
    | 'fetch_error'
    | 'rich_results_error'
    | 'mobile_usability'
    | 'not_indexed';
  verdict: string;
  coverageState: string;
  googleCanonical: string | null;
  userCanonical: string | null;
  detectedAt: string;
  recommendedFix: string;
}

export interface SeoAuditLogEntry {
  id: string;
  timestamp: string;
  type:
    | 'weekly_run'
    | 'override_applied'
    | 'qa_kept'
    | 'qa_rollback'
    | 'manual_rollback'
    | 'structural_issue'
    | 'skipped';
  path?: string;
  reason?: string;
  details: Record<string, unknown>;
}

export interface SeoAuditLogStore {
  version: 1;
  lastWeeklyRunDate: string | null;
  lastWeeklyRunAt: string | null;
  weeklySummary: {
    evaluated: number;
    kept: number;
    rolledBack: number;
    flaggedCandidates: number;
    appliedOverrides: number;
    structuralIssuesCount: number;
    estNeuronsUsed: number;
    dryRun: boolean;
  } | null;
  structuralIssuesForAiStudio: SeoStructuralIssue[];
  entries: SeoAuditLogEntry[];
}

export interface PreviewInventoryItem {
  path: string;
  title: string;
  description: string;
  bodyText: string;
  kind: 'topics_index' | 'category' | 'topic';
  categoryHe?: string;
}

export interface ScoredSeoCandidate {
  path: string;
  url: string;
  score: number;
  reason: SeoCandidateReason;
  signals: string[];
  baselineCtr: number;
  baselinePosition: number;
  baselineImpressions: number;
  baselineClicks: number;
  coverageState: string | null;
  verdict: string | null;
  inventory: PreviewInventoryItem;
}

export const KV_SEO_OVERRIDES_KEY = 'seo:auto:overrides:v1';
export const KV_SEO_AUDIT_LOG_KEY = 'seo:auto:audit_log:v1';
const KV_SEO_AUTO_TTL_SECONDS = 7_776_000; // 90 days
const DEFAULT_AI_MODEL = '@cf/meta/llama-3.1-8b-instruct-fp8-fast';
const MAX_WEEKLY_REWRITES = 5;
const DEFAULT_WEEKLY_REWRITES = 4;
const QA_MIN_DAYS = 14;
const QA_NEUTRAL_FINALIZE_DAYS = 21;
const REWRITE_COOLDOWN_DAYS = 21;
const ROLLBACK_COOLDOWN_DAYS = 28;
const MAX_AUDIT_ENTRIES = 50;
const ISOLATE_CACHE_TTL_MS = 60_000;

let isolateOverridesCache: { loadedAtMs: number; data: SeoOverridesMap } | null = null;

export function invalidateSeoOverridesCache(): void {
  isolateOverridesCache = null;
}

export function normalizePublicPath(rawPathOrUrl: string): string {
  let pathname = rawPathOrUrl.trim();
  if (pathname.startsWith('http://') || pathname.startsWith('https://')) {
    try {
      pathname = new URL(pathname).pathname;
    } catch {
      return '';
    }
  }
  if (!pathname.startsWith('/')) pathname = `/${pathname}`;
  if (pathname.length > 1) pathname = pathname.replace(/\/+$/, '');
  return pathname;
}

export function isEligiblePublicPreviewPath(path: string): boolean {
  const p = normalizePublicPath(path);
  return p === '/topics' || p.startsWith('/category/') || p.startsWith('/topic/');
}

export async function loadSeoOverrides(env: { FEED_CACHE: KVNamespace }): Promise<SeoOverridesMap> {
  try {
    const raw = await env.FEED_CACHE.get(KV_SEO_OVERRIDES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SeoOverridesMap;
      if (parsed && typeof parsed === 'object' && parsed.overrides && typeof parsed.overrides === 'object') {
        return parsed;
      }
    }
  } catch {
    // Fallback to empty map
  }
  return { version: 1, updatedAt: new Date().toISOString(), overrides: {} };
}

/**
 * Edge-fast read helper (60s isolate cache, zero AI calls per crawl).
 */
export async function loadSeoOverridesCached(env: { FEED_CACHE: KVNamespace }): Promise<SeoOverridesMap> {
  const now = Date.now();
  if (isolateOverridesCache && now - isolateOverridesCache.loadedAtMs < ISOLATE_CACHE_TTL_MS) {
    return isolateOverridesCache.data;
  }
  const data = await loadSeoOverrides(env);
  isolateOverridesCache = { loadedAtMs: now, data };
  return data;
}

export function getActiveOverrideForPath(
  overridesMap: SeoOverridesMap | null | undefined,
  path: string,
): SeoOverrideContent | null {
  if (!overridesMap?.overrides) return null;
  const norm = normalizePublicPath(path);
  const rec = overridesMap.overrides[norm];
  if (!rec) return null;
  if (rec.status !== 'active' && rec.status !== 'kept') return null;
  return rec.override || null;
}

export async function loadSeoAuditLog(env: { FEED_CACHE: KVNamespace }): Promise<SeoAuditLogStore> {
  try {
    const raw = await env.FEED_CACHE.get(KV_SEO_AUDIT_LOG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SeoAuditLogStore;
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.entries)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to empty store
  }
  return {
    version: 1,
    lastWeeklyRunDate: null,
    lastWeeklyRunAt: null,
    weeklySummary: null,
    structuralIssuesForAiStudio: [],
    entries: [],
  };
}

function daysBetween(olderIso: string, now: Date): number {
  const ms = Date.parse(olderIso);
  if (Number.isNaN(ms)) return 999;
  return (now.getTime() - ms) / 86_400_000;
}

function buildPageMetricsByPath(topPages: GscMetricRow[]): Map<string, GscMetricRow> {
  const map = new Map<string, GscMetricRow>();
  for (const row of topPages) {
    const p = normalizePublicPath(row.key);
    if (!p) continue;
    const prev = map.get(p);
    if (!prev || row.impressions > prev.impressions) {
      map.set(p, row);
    }
  }
  return map;
}

function buildInspectionsByPath(inspections: GscUrlInspectionSummary[]): Map<string, GscUrlInspectionSummary> {
  const map = new Map<string, GscUrlInspectionSummary>();
  for (const ins of inspections) {
    const p = normalizePublicPath(ins.url);
    if (p) map.set(p, ins);
  }
  return map;
}

/**
 * Extracts structural, canonical, robots, fetch, and rich-result issues from GSC inspections
 * so they can be surfaced in the audit log and pasted into Google AI Studio if UI/code fixes are needed.
 */
export function extractStructuralIssues(
  inspections: GscUrlInspectionSummary[],
  detectedAt: string,
): SeoStructuralIssue[] {
  const issues: SeoStructuralIssue[] = [];
  for (const ins of inspections) {
    const path = normalizePublicPath(ins.url);
    if (!path) continue;
    const cov = (ins.coverageState || '').toLowerCase();

    if (ins.robotsTxtState === 'DISALLOWED') {
      issues.push({
        path,
        url: ins.url,
        issueType: 'robots_blocked',
        verdict: ins.verdict,
        coverageState: ins.coverageState,
        googleCanonical: ins.googleCanonical,
        userCanonical: ins.userCanonical,
        detectedAt,
        recommendedFix: 'Verify robots.txt Allow rules in chatfxp-seo and ensure no unintended Disallow matches this path.',
      });
    }

    if (ins.pageFetchState && ins.pageFetchState !== 'SUCCESSFUL' && ins.pageFetchState !== 'PAGE_FETCH_STATE_UNSPECIFIED' && ins.pageFetchState !== 'UNKNOWN') {
      issues.push({
        path,
        url: ins.url,
        issueType: 'fetch_error',
        verdict: ins.verdict,
        coverageState: ins.coverageState,
        googleCanonical: ins.googleCanonical,
        userCanonical: ins.userCanonical,
        detectedAt,
        recommendedFix: `Investigate HTTP fetch status (${ins.pageFetchState}) on ${ins.url} via Cloudflare Worker logs.`,
      });
    }

    if (
      ins.googleCanonical &&
      ins.userCanonical &&
      ins.googleCanonical.replace(/\/+$/, '') !== ins.userCanonical.replace(/\/+$/, '')
    ) {
      issues.push({
        path,
        url: ins.url,
        issueType: 'canonical_mismatch',
        verdict: ins.verdict,
        coverageState: ins.coverageState,
        googleCanonical: ins.googleCanonical,
        userCanonical: ins.userCanonical,
        detectedAt,
        recommendedFix: `Google chose ${ins.googleCanonical} over user canonical ${ins.userCanonical}. Align internal links, sitemap, and canonical tag.`,
      });
    }

    if (ins.richResultsVerdict === 'FAIL') {
      issues.push({
        path,
        url: ins.url,
        issueType: 'rich_results_error',
        verdict: ins.verdict,
        coverageState: ins.coverageState,
        googleCanonical: ins.googleCanonical,
        userCanonical: ins.userCanonical,
        detectedAt,
        recommendedFix: 'Validate JSON-LD (DiscussionForumPosting / CollectionPage / FAQPage) in Google Rich Results Test.',
      });
    }

    if (ins.mobileUsabilityVerdict === 'FAIL') {
      issues.push({
        path,
        url: ins.url,
        issueType: 'mobile_usability',
        verdict: ins.verdict,
        coverageState: ins.coverageState,
        googleCanonical: ins.googleCanonical,
        userCanonical: ins.userCanonical,
        detectedAt,
        recommendedFix: 'Paste into Google AI Studio to fix mobile tap targets, font sizing, or horizontal overflow.',
      });
    }

    if (
      ins.verdict === 'FAIL' ||
      cov.includes('crawled - currently not indexed') ||
      cov.includes('discovered - currently not indexed')
    ) {
      issues.push({
        path,
        url: ins.url,
        issueType: 'not_indexed',
        verdict: ins.verdict,
        coverageState: ins.coverageState,
        googleCanonical: ins.googleCanonical,
        userCanonical: ins.userCanonical,
        detectedAt,
        recommendedFix: 'Expand Hebrew intro + FAQ copy via KV override and strengthen internal links from /topics and category hubs.',
      });
    }
  }
  return issues;
}

/**
 * Pure Opportunity Scorer: flags top 3-5 public preview URLs per week.
 */
export function scoreSeoCandidates(
  report: GscDailyReport,
  previewInventory: PreviewInventoryItem[],
  existingOverrides: Record<string, SeoOverrideRecord>,
  now = new Date(),
  maxCandidates = DEFAULT_WEEKLY_REWRITES,
): { candidates: ScoredSeoCandidate[]; structuralIssues: SeoStructuralIssue[] } {
  const cap = Math.min(Math.max(maxCandidates, 1), MAX_WEEKLY_REWRITES);
  const rootDomain = report.rootDomain || 'chatfxp.com';
  const metricsByPath = buildPageMetricsByPath(report.analytics?.topPages || []);
  const inspectionsByPath = buildInspectionsByPath(report.inspections || []);
  const structuralIssues = extractStructuralIssues(report.inspections || [], now.toISOString());

  const candidates: ScoredSeoCandidate[] = [];

  for (const item of previewInventory) {
    const path = normalizePublicPath(item.path);
    if (!isEligiblePublicPreviewPath(path)) continue;

    // Respect cooldowns so pages aren't churned every week
    const existing = existingOverrides[path];
    if (existing) {
      const ageDays = daysBetween(existing.changedAt, now);
      if (existing.status === 'active' && ageDays < REWRITE_COOLDOWN_DAYS) continue;
      if (existing.status === 'rolled_back' && ageDays < ROLLBACK_COOLDOWN_DAYS) continue;
      if (existing.status === 'kept' && ageDays < REWRITE_COOLDOWN_DAYS) continue;
    }

    const metrics = metricsByPath.get(path);
    const ins = inspectionsByPath.get(path);
    const impressions = metrics?.impressions ?? 0;
    const clicks = metrics?.clicks ?? 0;
    const ctr = metrics?.ctr ?? 0;
    const position = metrics?.position ?? 0;
    const cov = (ins?.coverageState || '').toLowerCase();

    let score = 0;
    let primaryReason: SeoCandidateReason | null = null;
    const signals: string[] = [];

    // 1. High impressions + low CTR (title/meta rewrite candidate)
    if ((impressions >= 30 && position > 0 && position <= 12 && ctr < 0.035) || (impressions >= 15 && position > 0 && position <= 20 && ctr < 0.02)) {
      const ctrGap = Math.max(0.035 - ctr, 0.005);
      const pts = Math.round(60 + Math.min(impressions / 10, 40) + ctrGap * 400);
      score += pts;
      primaryReason = 'low_ctr_high_impressions';
      signals.push(`high_impressions(${impressions})_low_ctr(${(ctr * 100).toFixed(2)}%)_pos(${position})`);
    }

    // 2. "Crawled - currently not indexed" or thin preview copy (summary/FAQ expansion candidate)
    const isCrawledNotIndexed =
      cov.includes('crawled - currently not indexed') ||
      cov.includes('discovered - currently not indexed') ||
      cov.includes('not indexed') ||
      ins?.verdict === 'NEUTRAL';
    const isThinCopy = item.bodyText.trim().length < 240;

    if (isCrawledNotIndexed || isThinCopy) {
      const pts = (isCrawledNotIndexed ? 75 : 0) + (isThinCopy ? 35 : 0);
      score += pts;
      if (!primaryReason || isCrawledNotIndexed) {
        primaryReason = 'crawled_not_indexed_or_thin';
      }
      if (isCrawledNotIndexed) signals.push(`coverage(${ins?.coverageState || ins?.verdict || 'not_indexed'})`);
      if (isThinCopy) signals.push(`thin_preview_copy(${item.bodyText.trim().length}_chars)`);
    }

    // 3. Structured-data, canonical, or indexing errors
    const hasCanonicalMismatch = Boolean(
      ins?.googleCanonical &&
        ins?.userCanonical &&
        ins.googleCanonical.replace(/\/+$/, '') !== ins.userCanonical.replace(/\/+$/, ''),
    );
    const hasRichOrIndexError =
      ins?.verdict === 'FAIL' ||
      ins?.richResultsVerdict === 'FAIL' ||
      hasCanonicalMismatch;

    if (hasRichOrIndexError) {
      score += 80;
      if (!primaryReason) primaryReason = 'structured_or_indexing_error';
      if (ins?.verdict === 'FAIL') signals.push('inspection_verdict_fail');
      if (ins?.richResultsVerdict === 'FAIL') signals.push('rich_results_fail');
      if (hasCanonicalMismatch) signals.push('canonical_mismatch');
    }

    if (score > 0 && primaryReason) {
      candidates.push({
        path,
        url: `https://${rootDomain}${path}`,
        score,
        reason: primaryReason,
        signals,
        baselineCtr: ctr,
        baselinePosition: position,
        baselineImpressions: impressions,
        baselineClicks: clicks,
        coverageState: ins?.coverageState || null,
        verdict: ins?.verdict || null,
        inventory: item,
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score || b.baselineImpressions - a.baselineImpressions);
  return {
    candidates: candidates.slice(0, cap),
    structuralIssues,
  };
}

/**
 * Pure Self-QA & Auto-Rollback Evaluator:
 * After 14-21 days, keeps overrides that improved CTR/impressions/position/indexing
 * and automatically rolls back any override that degraded performance.
 */
export function evaluateActiveOverrides(
  existingOverrides: Record<string, SeoOverrideRecord>,
  report: GscDailyReport,
  now = new Date(),
): {
  updatedOverrides: Record<string, SeoOverrideRecord>;
  evaluatedCount: number;
  keptCount: number;
  rolledBackCount: number;
  auditEntries: SeoAuditLogEntry[];
} {
  const updatedOverrides: Record<string, SeoOverrideRecord> = { ...existingOverrides };
  const metricsByPath = buildPageMetricsByPath(report.analytics?.topPages || []);
  const inspectionsByPath = buildInspectionsByPath(report.inspections || []);
  const auditEntries: SeoAuditLogEntry[] = [];
  const nowIso = now.toISOString();

  let evaluatedCount = 0;
  let keptCount = 0;
  let rolledBackCount = 0;

  for (const [path, rec] of Object.entries(existingOverrides)) {
    if (rec.status !== 'active') continue;
    const elapsedDays = daysBetween(rec.changedAt, now);
    if (elapsedDays < QA_MIN_DAYS) continue;

    evaluatedCount++;
    const latest = metricsByPath.get(path);
    const ins = inspectionsByPath.get(path);
    const latestCtr = latest?.ctr ?? 0;
    const latestPosition = latest?.position ?? 0;
    const latestImpressions = latest?.impressions ?? 0;
    const latestClicks = latest?.clicks ?? 0;

    const hasComparableTraffic = rec.baselineImpressions >= 20 || latestImpressions >= 20;
    const ctrDegraded =
      hasComparableTraffic && rec.baselineCtr > 0 && latestCtr < rec.baselineCtr * 0.85;
    const positionDegraded =
      hasComparableTraffic &&
      rec.baselinePosition > 0 &&
      latestPosition > 0 &&
      latestPosition > rec.baselinePosition + 2.0;
    const impressionsDegraded =
      rec.baselineImpressions >= 30 && latestImpressions < rec.baselineImpressions * 0.65;

    const improved =
      (rec.baselineCtr > 0 && latestCtr >= rec.baselineCtr * 1.05) ||
      (rec.baselineImpressions > 0 && latestImpressions >= rec.baselineImpressions * 1.1) ||
      (rec.baselinePosition > 0 && latestPosition > 0 && latestPosition <= rec.baselinePosition - 1.0) ||
      (rec.reason === 'crawled_not_indexed_or_thin' && ins?.verdict === 'PASS') ||
      (rec.baselineImpressions === 0 && latestImpressions >= 15);

    if (ctrDegraded || positionDegraded || impressionsDegraded) {
      rolledBackCount++;
      const restored = rec.previousOverride;
      updatedOverrides[path] = {
        ...rec,
        status: restored ? 'kept' : 'rolled_back',
        evaluatedAt: nowIso,
        evaluationOutcome: 'degraded_rolled_back',
        latestCtr,
        latestPosition,
        latestImpressions,
        latestClicks,
        override: restored || rec.override,
        previousOverride: null,
      };
      auditEntries.push({
        id: `qa-rb-${Date.now()}-${path.replace(/[^a-z0-9]/gi, '').slice(0, 12)}`,
        timestamp: nowIso,
        type: 'qa_rollback',
        path,
        reason: ctrDegraded ? 'ctr_degraded' : positionDegraded ? 'position_degraded' : 'impressions_degraded',
        details: {
          elapsedDays: Math.round(elapsedDays),
          baselineCtr: rec.baselineCtr,
          latestCtr,
          baselinePosition: rec.baselinePosition,
          latestPosition,
          baselineImpressions: rec.baselineImpressions,
          latestImpressions,
          restoredPreviousOverride: Boolean(restored),
        },
      });
    } else if (improved) {
      keptCount++;
      updatedOverrides[path] = {
        ...rec,
        status: 'kept',
        evaluatedAt: nowIso,
        evaluationOutcome: 'improved_kept',
        latestCtr,
        latestPosition,
        latestImpressions,
        latestClicks,
      };
      auditEntries.push({
        id: `qa-keep-${Date.now()}-${path.replace(/[^a-z0-9]/gi, '').slice(0, 12)}`,
        timestamp: nowIso,
        type: 'qa_kept',
        path,
        reason: 'improved_metrics',
        details: {
          elapsedDays: Math.round(elapsedDays),
          baselineCtr: rec.baselineCtr,
          latestCtr,
          baselinePosition: rec.baselinePosition,
          latestPosition,
          baselineImpressions: rec.baselineImpressions,
          latestImpressions,
          inspectionVerdict: ins?.verdict || null,
        },
      });
    } else if (elapsedDays >= QA_NEUTRAL_FINALIZE_DAYS) {
      keptCount++;
      updatedOverrides[path] = {
        ...rec,
        status: 'kept',
        evaluatedAt: nowIso,
        evaluationOutcome: 'neutral_kept',
        latestCtr,
        latestPosition,
        latestImpressions,
        latestClicks,
      };
      auditEntries.push({
        id: `qa-neut-${Date.now()}-${path.replace(/[^a-z0-9]/gi, '').slice(0, 12)}`,
        timestamp: nowIso,
        type: 'qa_kept',
        path,
        reason: 'neutral_after_21d',
        details: {
          elapsedDays: Math.round(elapsedDays),
          baselineCtr: rec.baselineCtr,
          latestCtr,
          baselinePosition: rec.baselinePosition,
          latestPosition,
        },
      });
    }
  }

  return { updatedOverrides, evaluatedCount, keptCount, rolledBackCount, auditEntries };
}

function cleanPlainHe(val: unknown): string {
  if (typeof val !== 'string') return '';
  return val
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasHebrew(text: string): boolean {
  return /[\u0590-\u05FF]/.test(text);
}

/**
 * Strictly validates Workers AI JSON output so malformed, non-Hebrew, or unsafe copy
 * is NEVER written to KV.
 */
export function validateAiOverride(rawOutput: string): SeoOverrideContent | null {
  if (!rawOutput || typeof rawOutput !== 'string') return null;
  let jsonStr = rawOutput.trim();
  // Strip optional ```json ... ``` wrappers
  jsonStr = jsonStr.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  const firstBrace = jsonStr.indexOf('{');
  const lastBrace = jsonStr.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace <= firstBrace) return null;
  jsonStr = jsonStr.slice(firstBrace, lastBrace + 1);

  let parsed: {
    title?: unknown;
    description?: unknown;
    introHe?: unknown;
    faq?: unknown;
  };
  try {
    parsed = JSON.parse(jsonStr) as typeof parsed;
  } catch {
    return null;
  }

  const title = cleanPlainHe(parsed.title).slice(0, 78);
  const description = cleanPlainHe(parsed.description).slice(0, 185);
  const introHe = cleanPlainHe(parsed.introHe).slice(0, 450);

  if (title.length < 18 || !hasHebrew(title)) return null;
  if (description.length < 60 || !hasHebrew(description)) return null;
  if (introHe.length < 70 || !hasHebrew(introHe)) return null;

  const rawFaq = Array.isArray(parsed.faq) ? parsed.faq : [];
  const faq: SeoFaqItem[] = [];
  for (const entry of rawFaq.slice(0, 3)) {
    if (!entry || typeof entry !== 'object') continue;
    const q = cleanPlainHe((entry as { question?: unknown }).question).slice(0, 140);
    const a = cleanPlainHe((entry as { answer?: unknown }).answer).slice(0, 320);
    if (q.length >= 10 && a.length >= 20 && hasHebrew(q) && hasHebrew(a)) {
      faq.push({ question: q, answer: a });
    }
  }
  if (faq.length < 2) return null;

  return { title, description, introHe, faq };
}

export async function generateAiSeoOverride(
  env: SeoAutoEnv,
  candidate: ScoredSeoCandidate,
): Promise<{ override: SeoOverrideContent | null; model: string; estNeurons: number; error?: string }> {
  const model = (env.AI_MODEL || DEFAULT_AI_MODEL).trim();
  if (!env.AI) {
    return { override: null, model, estNeurons: 0, error: 'AI binding not configured on chatfxp-seo.' };
  }

  const systemPrompt = [
    'You are an expert Hebrew SEO editor for chatfxp.com (Israeli community portal).',
    'Return ONLY a valid JSON object with NO markdown fences and NO extra commentary:',
    '{"title":"...","description":"...","introHe":"...","faq":[{"question":"...","answer":"..."},{"question":"...","answer":"..."}]}',
    'Rules:',
    '- Language: natural, fluent Israeli Hebrew.',
    '- title: 32-65 chars, compelling CTR hook, truthful to the page topic, ends with "| chatfxp.com".',
    '- description: 100-158 chars, clear value proposition and call to read.',
    '- introHe: 140-340 chars, helpful original Hebrew intro paragraph expanding context for searchers.',
    '- faq: exactly 2 or 3 concise, factual Hebrew Q&A pairs relevant to the page.',
    '- Never include HTML tags, clickbait lies, or private/dating claims.',
  ].join('\n');

  const userPrompt = [
    `Path: ${candidate.path}`,
    `Reason flagged: ${candidate.reason} (${candidate.signals.join(', ')})`,
    `Current title: ${candidate.inventory.title}`,
    `Current description: ${candidate.inventory.description}`,
    `Current body snippet: ${candidate.inventory.bodyText.slice(0, 420)}`,
    `Current GSC metrics: impressions=${candidate.baselineImpressions}, ctr=${(candidate.baselineCtr * 100).toFixed(2)}%, pos=${candidate.baselinePosition}`,
  ].join('\n');

  try {
    const res = (await env.AI.run(model, {
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: 480,
      temperature: 0.35,
    })) as { response?: string; usage?: { prompt_tokens?: number; completion_tokens?: number } };

    const rawText = typeof res?.response === 'string' ? res.response : '';
    const inTokens = res?.usage?.prompt_tokens ?? Math.ceil((systemPrompt.length + userPrompt.length) / 3.5);
    const outTokens = res?.usage?.completion_tokens ?? Math.ceil(rawText.length / 3.5);
    // llama-3.1-8b-instruct-fp8-fast pricing: ~4.11 Neurons / 1k input, ~34.55 Neurons / 1k output -> ~5-12 Neurons/call
    const estNeurons = Math.max(1, Math.ceil((inTokens / 1000) * 4.2 + (outTokens / 1000) * 35));

    const validated = validateAiOverride(rawText);
    if (!validated) {
      return { override: null, model, estNeurons, error: 'AI response failed strict Hebrew SEO JSON validation.' };
    }
    return { override: validated, model, estNeurons };
  } catch (err) {
    return {
      override: null,
      model,
      estNeurons: 0,
      error: err instanceof Error ? err.message : 'Workers AI call failed',
    };
  }
}

export async function runWeeklySeoAutoLoop(
  env: SeoAutoEnv,
  previewInventory: PreviewInventoryItem[],
  options?: {
    dryRun?: boolean;
    maxRewrites?: number;
    forceRefreshGsc?: boolean;
    coreUrls?: string[];
    now?: Date;
  },
): Promise<{
  ok: boolean;
  dryRun: boolean;
  reportDateKey: string | null;
  qa: { evaluated: number; kept: number; rolledBack: number };
  candidates: ScoredSeoCandidate[];
  appliedPaths: string[];
  structuralIssues: SeoStructuralIssue[];
  estNeuronsUsed: number;
  error?: string;
}> {
  const dryRun = Boolean(options?.dryRun);
  const now = options?.now || new Date();
  const nowIso = now.toISOString();
  const todayKey = nowIso.slice(0, 10);
  const maxRewrites = Math.min(Math.max(options?.maxRewrites ?? DEFAULT_WEEKLY_REWRITES, 1), MAX_WEEKLY_REWRITES);

  // 1. Load or refresh GSC snapshot from KV
  let gscReport: GscDailyReport | null = null;
  if (options?.forceRefreshGsc && !dryRun && options.coreUrls) {
    const syncRes = await runDailyGscSync(env, options.coreUrls);
    gscReport = syncRes.report;
  }
  if (!gscReport) {
    const cached = await readCachedGscReport(env);
    gscReport = cached.report;
    if (!gscReport && !dryRun && options?.coreUrls && env.GSC_SERVICE_ACCOUNT_JSON) {
      const syncRes = await runDailyGscSync(env, options.coreUrls);
      gscReport = syncRes.report;
    }
  }

  if (!gscReport) {
    return {
      ok: false,
      dryRun,
      reportDateKey: null,
      qa: { evaluated: 0, kept: 0, rolledBack: 0 },
      candidates: [],
      appliedPaths: [],
      structuralIssues: [],
      estNeuronsUsed: 0,
      error: 'No GSC report available in KV. Configure GSC_SERVICE_ACCOUNT_JSON and run POST /api/seo/gsc/sync first.',
    };
  }

  // 2. Load current KV overrides & audit log
  const [overridesMap, auditStore] = await Promise.all([
    loadSeoOverrides(env),
    loadSeoAuditLog(env),
  ]);

  // 3. Run 14-21 day Self-QA & Auto-Rollback on active overrides
  const qa = evaluateActiveOverrides(overridesMap.overrides, gscReport, now);

  // 4. Score & flag top 3-5 public preview candidates + collect structural issues
  const { candidates, structuralIssues } = scoreSeoCandidates(
    gscReport,
    previewInventory,
    qa.updatedOverrides,
    now,
    maxRewrites,
  );

  // In dry-run mode: zero AI calls, zero KV writes
  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      reportDateKey: gscReport.dateKey,
      qa: { evaluated: qa.evaluatedCount, kept: qa.keptCount, rolledBack: qa.rolledBackCount },
      candidates,
      appliedPaths: [],
      structuralIssues,
      estNeuronsUsed: 0,
    };
  }

  // 5. Generate & validate safe Workers AI KV overrides for flagged candidates (capped)
  const nextOverrides: Record<string, SeoOverrideRecord> = { ...qa.updatedOverrides };
  const newAuditEntries: SeoAuditLogEntry[] = [...qa.auditEntries];
  const appliedPaths: string[] = [];
  let estNeuronsUsed = 0;

  for (const candidate of candidates.slice(0, maxRewrites)) {
    const aiRes = await generateAiSeoOverride(env, candidate);
    estNeuronsUsed += aiRes.estNeurons;

    if (!aiRes.override) {
      newAuditEntries.push({
        id: `skip-${Date.now()}-${candidate.path.replace(/[^a-z0-9]/gi, '').slice(0, 12)}`,
        timestamp: nowIso,
        type: 'skipped',
        path: candidate.path,
        reason: aiRes.error || 'validation_failed',
        details: { score: candidate.score, signals: candidate.signals, estNeurons: aiRes.estNeurons },
      });
      continue;
    }

    const prevRecord = nextOverrides[candidate.path];
    const previousOverride =
      prevRecord && (prevRecord.status === 'active' || prevRecord.status === 'kept')
        ? prevRecord.override
        : null;

    nextOverrides[candidate.path] = {
      path: candidate.path,
      status: 'active',
      reason: candidate.reason,
      changedAt: nowIso,
      evaluatedAt: null,
      evaluationOutcome: 'pending',
      baselineCtr: candidate.baselineCtr,
      baselinePosition: candidate.baselinePosition,
      baselineImpressions: candidate.baselineImpressions,
      baselineClicks: candidate.baselineClicks,
      override: aiRes.override,
      previousOverride,
      model: aiRes.model,
      estNeurons: aiRes.estNeurons,
    };
    appliedPaths.push(candidate.path);
    newAuditEntries.push({
      id: `apply-${Date.now()}-${candidate.path.replace(/[^a-z0-9]/gi, '').slice(0, 12)}`,
      timestamp: nowIso,
      type: 'override_applied',
      path: candidate.path,
      reason: candidate.reason,
      details: {
        score: candidate.score,
        signals: candidate.signals,
        baselineCtr: candidate.baselineCtr,
        baselinePosition: candidate.baselinePosition,
        baselineImpressions: candidate.baselineImpressions,
        newTitle: aiRes.override.title,
        faqCount: aiRes.override.faq.length,
        estNeurons: aiRes.estNeurons,
      },
    });
  }

  // 6. Save coalesced overrides map (only if QA or AI changed anything)
  const overridesChanged = appliedPaths.length > 0 || qa.evaluatedCount > 0;
  if (overridesChanged) {
    const nextMap: SeoOverridesMap = {
      version: 1,
      updatedAt: nowIso,
      overrides: nextOverrides,
    };
    await env.FEED_CACHE.put(KV_SEO_OVERRIDES_KEY, JSON.stringify(nextMap), {
      expirationTtl: KV_SEO_AUTO_TTL_SECONDS,
      metadata: { updatedAt: nowIso, count: Object.keys(nextOverrides).length },
    });
    invalidateSeoOverridesCache();
  }

  // 7. Save compact rolling audit log (max 50 entries) + structural issues for Google AI Studio
  const runSummary = {
    evaluated: qa.evaluatedCount,
    kept: qa.keptCount,
    rolledBack: qa.rolledBackCount,
    flaggedCandidates: candidates.length,
    appliedOverrides: appliedPaths.length,
    structuralIssuesCount: structuralIssues.length,
    estNeuronsUsed,
    dryRun: false,
  };
  const weeklyEntry: SeoAuditLogEntry = {
    id: `weekly-${todayKey}-${Date.now().toString(36)}`,
    timestamp: nowIso,
    type: 'weekly_run',
    details: { ...runSummary, appliedPaths },
  };

  const nextAuditStore: SeoAuditLogStore = {
    version: 1,
    lastWeeklyRunDate: todayKey,
    lastWeeklyRunAt: nowIso,
    weeklySummary: runSummary,
    structuralIssuesForAiStudio: structuralIssues.slice(0, 25),
    entries: [weeklyEntry, ...newAuditEntries, ...auditStore.entries].slice(0, MAX_AUDIT_ENTRIES),
  };

  await env.FEED_CACHE.put(KV_SEO_AUDIT_LOG_KEY, JSON.stringify(nextAuditStore), {
    expirationTtl: KV_SEO_AUTO_TTL_SECONDS,
    metadata: { lastWeeklyRunDate: todayKey, updatedAt: nowIso },
  });

  return {
    ok: true,
    dryRun: false,
    reportDateKey: gscReport.dateKey,
    qa: { evaluated: qa.evaluatedCount, kept: qa.keptCount, rolledBack: qa.rolledBackCount },
    candidates,
    appliedPaths,
    structuralIssues,
    estNeuronsUsed,
  };
}

export async function rollbackSeoOverridePath(
  env: SeoAutoEnv,
  rawPath: string,
): Promise<{ ok: boolean; path: string; restoredPrevious: boolean; error?: string }> {
  const path = normalizePublicPath(rawPath);
  const overridesMap = await loadSeoOverrides(env);
  const rec = overridesMap.overrides[path];
  if (!rec) {
    return { ok: false, path, restoredPrevious: false, error: `No SEO override found for ${path}` };
  }

  const nowIso = new Date().toISOString();
  const restored = rec.previousOverride;
  overridesMap.overrides[path] = {
    ...rec,
    status: restored ? 'kept' : 'rolled_back',
    evaluatedAt: nowIso,
    evaluationOutcome: 'degraded_rolled_back',
    override: restored || rec.override,
    previousOverride: null,
  };
  overridesMap.updatedAt = nowIso;

  await env.FEED_CACHE.put(KV_SEO_OVERRIDES_KEY, JSON.stringify(overridesMap), {
    expirationTtl: KV_SEO_AUTO_TTL_SECONDS,
    metadata: { updatedAt: nowIso, count: Object.keys(overridesMap.overrides).length },
  });
  invalidateSeoOverridesCache();

  const auditStore = await loadSeoAuditLog(env);
  const manualEntry: SeoAuditLogEntry = {
    id: `manual-rb-${Date.now().toString(36)}`,
    timestamp: nowIso,
    type: 'manual_rollback',
    path,
    reason: 'operator_requested',
    details: { restoredPreviousOverride: Boolean(restored) },
  };
  auditStore.entries = [manualEntry, ...auditStore.entries].slice(0, MAX_AUDIT_ENTRIES);

  await env.FEED_CACHE.put(KV_SEO_AUDIT_LOG_KEY, JSON.stringify(auditStore), {
    expirationTtl: KV_SEO_AUTO_TTL_SECONDS,
    metadata: { lastWeeklyRunDate: auditStore.lastWeeklyRunDate || '', updatedAt: nowIso },
  });

  return { ok: true, path, restoredPrevious: Boolean(restored) };
}
