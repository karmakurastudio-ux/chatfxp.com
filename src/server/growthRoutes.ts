/**
 * Server-side Growth, Invite Attribution, Weekly Digest & Funnel Metrics API
 *
 * Security & Privacy:
 * - Zero raw emails, names, or IP addresses persisted on anonymous events.
 * - Strictly validates invite targetPaths via isSafePublicGrowthPath (no open
 *   redirects, no private/dating/teen paths).
 * - GET /api/growth/stats requires authenticated admin/founder role.
 * - Rate-limits anonymous POST endpoints in memory.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Express, RequestHandler } from 'express';
import {
  PUBLIC_INTEREST_IDS,
  buildWeeklyDigestItems,
  isSafePublicGrowthPath,
  sanitizePublicGrowthPath,
  type PublicInterestId,
} from '../data/publicGrowthCatalog.ts';

type GrowthEventType =
  | 'visit'
  | 'signup'
  | 'first_post'
  | 'return_d7'
  | 'invite_created'
  | 'invite_opened'
  | 'invite_converted';

interface StoredGrowthEvent {
  eventType: GrowthEventType;
  sessionKey: string;
  landingPath: string;
  sourceBucket: 'organic' | 'whatsapp' | 'invite' | 'direct';
  deviceClass: 'mobile' | 'desktop';
  inviteCode?: string;
  dayKey: string;
  atIso: string;
}

interface StoredInvite {
  code: string;
  targetPath: string;
  createdAtIso: string;
  opensCount: number;
  signupsCount: number;
}

interface GrowthStoreState {
  events: StoredGrowthEvent[];
  invites: Record<string, StoredInvite>;
  unsubscribedCount: number;
}

const VALID_EVENT_TYPES = new Set<GrowthEventType>([
  'visit',
  'signup',
  'first_post',
  'return_d7',
  'invite_created',
  'invite_opened',
  'invite_converted',
]);

const VALID_SOURCES = new Set(['organic', 'whatsapp', 'invite', 'direct']);
const MAX_STORED_EVENTS = 10_000;
const STORE_PATH = path.resolve(process.cwd(), 'data', 'growth-metrics.json');

function loadInitialStore(): GrowthStoreState {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as Partial<GrowthStoreState>;
      return {
        events: Array.isArray(parsed.events) ? parsed.events.slice(-MAX_STORED_EVENTS) : [],
        invites: parsed.invites && typeof parsed.invites === 'object' ? parsed.invites : {},
        unsubscribedCount: typeof parsed.unsubscribedCount === 'number' ? parsed.unsubscribedCount : 0,
      };
    }
  } catch {
    // start clean in memory
  }
  return { events: [], invites: {}, unsubscribedCount: 0 };
}

function persistStore(state: GrowthStoreState): void {
  try {
    fs.mkdirSync(path.dirname(STORE_PATH), { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(state), 'utf8');
  } catch {
    // safe fallback for read-only environments
  }
}

export function registerGrowthRoutes(
  app: Express,
  opts: { requireAdminOrFounder: RequestHandler },
): void {
  const store = loadInitialStore();
  let saveTimer: ReturnType<typeof setTimeout> | null = null;
  const scheduleSave = () => {
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = null;
      persistStore(store);
    }, 1500);
  };

  // Lightweight per-key sliding counter to avoid abuse
  const rateBuckets = new Map<string, { count: number; resetAt: number }>();
  const allowRate = (key: string, maxPerMin: number): boolean => {
    const now = Date.now();
    const cur = rateBuckets.get(key);
    if (!cur || cur.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
      return true;
    }
    if (cur.count >= maxPerMin) return false;
    cur.count += 1;
    return true;
  };

  app.post('/api/growth/event', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const eventType = typeof body.eventType === 'string' ? (body.eventType as GrowthEventType) : null;
    if (!eventType || !VALID_EVENT_TYPES.has(eventType)) {
      res.status(400).json({ ok: false, error: 'Invalid eventType.' });
      return;
    }

    const sessionRaw = typeof body.sessionKey === 'string' ? body.sessionKey.trim() : 'anon';
    const sessionKey = /^[a-zA-Z0-9_-]{4,48}$/.test(sessionRaw) ? sessionRaw : 'anon';
    if (!allowRate(`evt:${sessionKey}`, 90)) {
      res.status(429).json({ ok: false, error: 'Too many events.' });
      return;
    }

    const landingPath = sanitizePublicGrowthPath(
      typeof body.landingPath === 'string' ? body.landingPath : '/',
    );
    const sourceBucket =
      typeof body.sourceBucket === 'string' && VALID_SOURCES.has(body.sourceBucket)
        ? (body.sourceBucket as StoredGrowthEvent['sourceBucket'])
        : 'direct';
    const deviceClass: StoredGrowthEvent['deviceClass'] =
      body.deviceClass === 'mobile' ? 'mobile' : 'desktop';
    const inviteCode =
      typeof body.inviteCode === 'string' && /^inv_[a-zA-Z0-9]{4,24}$/.test(body.inviteCode)
        ? body.inviteCode
        : undefined;

    const nowIso = new Date().toISOString();
    const dayKey = nowIso.slice(0, 10);

    store.events.push({
      eventType,
      sessionKey,
      landingPath,
      sourceBucket,
      deviceClass,
      ...(inviteCode ? { inviteCode } : {}),
      dayKey,
      atIso: nowIso,
    });
    if (store.events.length > MAX_STORED_EVENTS) {
      store.events.splice(0, store.events.length - MAX_STORED_EVENTS);
    }
    scheduleSave();

    res.status(200).json({ ok: true });
  });

  app.post('/api/invites', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawTarget = typeof body.targetPath === 'string' ? body.targetPath.trim() : '';
    if (!isSafePublicGrowthPath(rawTarget)) {
      res.status(400).json({ ok: false, error: 'Invalid or restricted invite target path.' });
      return;
    }
    const bucketKey = typeof body.creatorUid === 'string' ? `inv:${body.creatorUid.slice(0, 32)}` : 'inv:anon';
    if (!allowRate(bucketKey, 30)) {
      res.status(429).json({ ok: false, error: 'Too many invites created.' });
      return;
    }

    const code = `inv_${crypto.randomBytes(4).toString('hex')}`;
    store.invites[code] = {
      code,
      targetPath: rawTarget,
      createdAtIso: new Date().toISOString(),
      opensCount: 0,
      signupsCount: 0,
    };
    scheduleSave();

    res.status(201).json({
      ok: true,
      code,
      targetPath: rawTarget,
      url: `${rawTarget}${rawTarget.includes('?') ? '&' : '?'}inv=${code}`,
    });
  });

  app.get('/api/invites/:code', (req, res) => {
    const code = String(req.params.code || '').trim();
    if (!/^inv_[a-zA-Z0-9]{4,24}$/.test(code)) {
      res.status(400).json({ ok: false, error: 'Invalid invite code.' });
      return;
    }
    const invite = store.invites[code];
    if (!invite || !isSafePublicGrowthPath(invite.targetPath)) {
      res.status(404).json({ ok: false, error: 'Invite not found.' });
      return;
    }
    invite.opensCount += 1;
    scheduleSave();
    res.status(200).json({
      ok: true,
      code: invite.code,
      targetPath: invite.targetPath,
      opensCount: invite.opensCount,
    });
  });

  app.post('/api/invites/:code/convert', (req, res) => {
    const code = String(req.params.code || '').trim();
    if (!/^inv_[a-zA-Z0-9]{4,24}$/.test(code)) {
      res.status(400).json({ ok: false, error: 'Invalid invite code.' });
      return;
    }
    const invite = store.invites[code];
    if (!invite) {
      res.status(404).json({ ok: false, error: 'Invite not found.' });
      return;
    }
    invite.signupsCount += 1;
    scheduleSave();
    res.status(200).json({ ok: true, code: invite.code, signupsCount: invite.signupsCount });
  });

  app.get('/api/digest/weekly', (req, res) => {
    const rawInterests = typeof req.query.interests === 'string' ? req.query.interests : '';
    const interests = rawInterests
      .split(',')
      .map((s) => s.trim())
      .filter((s): s is PublicInterestId => PUBLIC_INTEREST_IDS.has(s))
      .slice(0, 3);

    const digest = buildWeeklyDigestItems(interests);
    res.status(200).json({
      ok: true,
      frequency: 'weekly',
      interests,
      ...digest,
    });
  });

  app.post('/api/digest/unsubscribe', (_req, res) => {
    store.unsubscribedCount += 1;
    scheduleSave();
    res.status(200).json({
      ok: true,
      messageHe: 'הוסרת בהצלחה מהסיכום השבועי. אפשר להפעיל מחדש בכל עת בהגדרות.',
    });
  });

  app.get('/api/growth/stats', opts.requireAdminOrFounder, (_req, res) => {
    const counts: Record<GrowthEventType, number> = {
      visit: 0,
      signup: 0,
      first_post: 0,
      return_d7: 0,
      invite_created: 0,
      invite_opened: 0,
      invite_converted: 0,
    };
    const bySource: Record<string, number> = { organic: 0, whatsapp: 0, invite: 0, direct: 0 };
    const byDevice: Record<string, number> = { mobile: 0, desktop: 0 };
    const byPath = new Map<string, number>();
    const byDay = new Map<string, { visits: number; signups: number; invites: number }>();

    for (const evt of store.events) {
      counts[evt.eventType] = (counts[evt.eventType] ?? 0) + 1;
      if (evt.eventType === 'visit') {
        bySource[evt.sourceBucket] = (bySource[evt.sourceBucket] ?? 0) + 1;
        byDevice[evt.deviceClass] = (byDevice[evt.deviceClass] ?? 0) + 1;
        byPath.set(evt.landingPath, (byPath.get(evt.landingPath) ?? 0) + 1);
      }
      const dayEntry = byDay.get(evt.dayKey) ?? { visits: 0, signups: 0, invites: 0 };
      if (evt.eventType === 'visit') dayEntry.visits += 1;
      if (evt.eventType === 'signup') dayEntry.signups += 1;
      if (evt.eventType === 'invite_converted') dayEntry.invites += 1;
      byDay.set(evt.dayKey, dayEntry);
    }

    const invitesList = Object.values(store.invites);
    const totalInviteOpens = invitesList.reduce((acc, inv) => acc + inv.opensCount, 0);
    const totalInviteSignups = invitesList.reduce((acc, inv) => acc + inv.signupsCount, 0);

    const topPages = Array.from(byPath.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([landingPath, visits]) => ({ path: landingPath, visits }));

    const daily = Array.from(byDay.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, 14)
      .map(([day, stats]) => ({ day, ...stats }));

    res.status(200).json({
      ok: true,
      totals: {
        visits: counts.visit,
        signups: counts.signup,
        firstPosts: counts.first_post,
        returnsDay7: counts.return_d7,
        invitesCreated: Math.max(counts.invite_created, invitesList.length),
        invitesOpened: Math.max(counts.invite_opened, totalInviteOpens),
        invitesConverted: Math.max(counts.invite_converted, totalInviteSignups),
        unsubscribedCount: store.unsubscribedCount,
      },
      bySource,
      byDevice,
      topPages,
      daily,
    });
  });
}
