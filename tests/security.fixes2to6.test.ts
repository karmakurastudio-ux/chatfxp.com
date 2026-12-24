import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.ts';
import type { TokenVerifierFn, VerifiedActor } from '../src/server/authAndSeo.ts';

const TEST_ACTORS: Record<string, VerifiedActor> = {
  tok_member: {
    uid: 'uid-sec-member-1',
    email: 'member@example.com',
    emailVerified: true,
    role: 'user',
    assignedSubsites: [],
  },
};

const testVerifier: TokenVerifierFn = async (token: string) => TEST_ACTORS[token] ?? null;

async function startTestServer() {
  const app = await createApp({ skipVite: true, tokenVerifier: testVerifier });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
  };
}

async function run(): Promise<void> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cfxp-sec-'));
  const storePath = path.join(tmpDir, 'moderation-store.json');
  const prevStore = process.env.MODERATION_STORE_PATH;
  const prevSecret = process.env.CLOUDFLARE_WORKER_SECRET;
  const prevOtpFlag = process.env.ALLOW_DEV_OTP_PREVIEW;
  const prevNodeEnv = process.env.NODE_ENV;

  process.env.MODERATION_STORE_PATH = storePath;
  delete process.env.CLOUDFLARE_WORKER_SECRET;
  delete process.env.ALLOW_DEV_OTP_PREVIEW;
  process.env.NODE_ENV = 'development';

  let srv = await startTestServer();
  try {
    // ── FIX #2: Girls-only rule never reads user-editable users/{uid}.gender ──
    {
      const rules = fs.readFileSync('firestore.rules', 'utf8');
      const fnMatch = rules.match(/function isFemaleOrAdmin\(\)\s*\{[\s\S]*?\n\s*\}/);
      assert.ok(fnMatch, 'isFemaleOrAdmin() function not found in firestore.rules');
      const fnBody = fnMatch[0];
      assert.ok(!fnBody.includes('/users/'), 'Fix #2 FAIL: isFemaleOrAdmin still reads /users/ doc');
      assert.ok(!fnBody.includes('.gender'), 'Fix #2 FAIL: isFemaleOrAdmin still checks editable gender field');
      assert.ok(
        fnBody.includes('girlsVerified') && fnBody.includes('girls_verified'),
        'Fix #2 FAIL: isFemaleOrAdmin must enforce claim or founder-assigned role',
      );
      console.log('PASS Fix #2: isFemaleOrAdmin uses admin-set role/claim only (no editable gender)');
    }

    // ── FIX #3: verifyCronSecret fails closed when secret is missing or wrong ──
    {
      delete process.env.CLOUDFLARE_WORKER_SECRET;
      const rMissing = await fetch(`${srv.baseUrl}/api/feed/ai-workers/ingest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [] }),
      });
      assert.equal(rMissing.status, 401, 'Fix #3 FAIL: ingest must reject when CLOUDFLARE_WORKER_SECRET is unset');

      const rCronMissing = await fetch(`${srv.baseUrl}/api/cron/persona-feed`, { method: 'POST' });
      assert.equal(rCronMissing.status, 401, 'Fix #3 FAIL: cron must reject when CLOUDFLARE_WORKER_SECRET is unset');

      process.env.CLOUDFLARE_WORKER_SECRET = 'super-secret-cron-token-123';
      const rWrong = await fetch(`${srv.baseUrl}/api/feed/ai-workers/ingest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer wrong-secret',
        },
        body: JSON.stringify({ items: [] }),
      });
      assert.equal(rWrong.status, 401, 'Fix #3 FAIL: ingest must reject wrong secret');

      const rValid = await fetch(`${srv.baseUrl}/api/feed/ai-workers/ingest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer super-secret-cron-token-123',
        },
        body: JSON.stringify({ items: [] }),
      });
      assert.notEqual(rValid.status, 401, 'Fix #3 FAIL: valid secret should pass auth');
      console.log('PASS Fix #3: verifyCronSecret fails closed when missing/wrong and accepts exact match');
    }

    // ── FIX #4: OTP preview code rejected unless ALLOW_DEV_OTP_PREVIEW=true in non-production ──
    {
      delete process.env.ALLOW_DEV_OTP_PREVIEW;
      const rBlocked = await fetch(`${srv.baseUrl}/api/auth/otp/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'nopreview@example.com' }),
      });
      assert.equal(rBlocked.status, 503, 'Fix #4 FAIL: OTP preview must be disabled without explicit flag');
      const blockedJson = (await rBlocked.json()) as Record<string, unknown>;
      assert.equal(blockedJson.previewCode, undefined, 'Fix #4 FAIL: previewCode leaked without flag');

      process.env.ALLOW_DEV_OTP_PREVIEW = 'true';
      const rAllowed = await fetch(`${srv.baseUrl}/api/auth/otp/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'devflag@example.com' }),
      });
      assert.equal(rAllowed.status, 200, 'Fix #4 FAIL: OTP preview should work with explicit local dev flag');
      const allowedJson = (await rAllowed.json()) as Record<string, unknown>;
      assert.equal(allowedJson.deliveryChannel, 'preview');
      assert.match(String(allowedJson.previewCode), /^\d{6}$/);
      console.log('PASS Fix #4: OTP preview disabled by default and requires explicit ALLOW_DEV_OTP_PREVIEW=true');
    }

    // ── FIX #5: /api/cloudflare/ai requires auth + per-user rate limit ──
    {
      const rUnauth = await fetch(`${srv.baseUrl}/api/cloudflare/ai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'ping' }),
      });
      assert.equal(rUnauth.status, 401, 'Fix #5 FAIL: unauthenticated /api/cloudflare/ai must return 401');

      let lastStatus = 0;
      for (let i = 0; i < 20; i += 1) {
        const res = await fetch(`${srv.baseUrl}/api/cloudflare/ai`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer tok_member',
          },
          body: JSON.stringify({ mode: 'ping' }),
        });
        lastStatus = res.status;
        assert.equal(res.status, 200, `Fix #5 FAIL: call #${i + 1} should succeed (got ${res.status})`);
      }
      assert.equal(lastStatus, 200);

      const rLimited = await fetch(`${srv.baseUrl}/api/cloudflare/ai`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer tok_member',
        },
        body: JSON.stringify({ mode: 'ping' }),
      });
      assert.equal(rLimited.status, 429, 'Fix #5 FAIL: 21st call in 60s must return 429');
      console.log('PASS Fix #5: /api/cloudflare/ai enforces auth (401) and per-user rate limit (20/min -> 429)');
    }

    // ── FIX #6: Moderation reports persist durably across server restart ──
    {
      const createRes = await fetch(`${srv.baseUrl}/api/moderation/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetType: 'post',
          targetId: 'post-persist-check-1',
          targetTitle: 'בדיקת שמירה מתמשכת',
          targetAuthorId: 'author-1',
          reason: 'spam',
        }),
      });
      assert.equal(createRes.status, 201);
      const created = (await createRes.json()) as { reportId: string };
      assert.ok(fs.existsSync(storePath), 'Fix #6 FAIL: moderation store file was not written to disk');

      // Simulate server restart with a brand new Express app instance
      await srv.close();
      srv = await startTestServer();

      const reloaded = JSON.parse(fs.readFileSync(storePath, 'utf8')) as {
        reports: Array<{ id: string; targetId: string }>;
      };
      assert.ok(
        reloaded.reports.some((r) => r.id === created.reportId && r.targetId === 'post-persist-check-1'),
        'Fix #6 FAIL: report not preserved across restart',
      );
      console.log('PASS Fix #6: moderation reports persist durably to disk across restart');
    }
  } finally {
    await srv.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
    if (prevStore === undefined) delete process.env.MODERATION_STORE_PATH;
    else process.env.MODERATION_STORE_PATH = prevStore;
    if (prevSecret === undefined) delete process.env.CLOUDFLARE_WORKER_SECRET;
    else process.env.CLOUDFLARE_WORKER_SECRET = prevSecret;
    if (prevOtpFlag === undefined) delete process.env.ALLOW_DEV_OTP_PREVIEW;
    else process.env.ALLOW_DEV_OTP_PREVIEW = prevOtpFlag;
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
  }

  console.log('\nALL 5 SECURITY FIX TESTS (Fixes #2-#6) PASSED.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
