import assert from 'node:assert/strict';
import { timingSafeEqual } from 'node:crypto';
import test from 'node:test';
import {
  applyCompanionInteraction,
  COMPANION_BY_ID,
  COMPANION_IDS,
  COMPANION_SPECS,
  COMPANION_XP_PER_LEVEL,
  computeCompanionLevelInfo,
  createDefaultCompanionState,
  hydrateCompanionState,
  mergeCompanionStateUpdate,
  normalizeCompanionAction,
  normalizeCompanionId,
  resetCompanionsTableReadyForTests,
} from '../workers/api/src/lib/companions.ts';
import { signSessionToken } from '../workers/api/src/lib/auth.ts';
import apiWorker from '../workers/api/src/index.ts';
import edgeWorker from '../worker/index.ts';

// Cloudflare Workers exposes crypto.subtle.timingSafeEqual; polyfill under Node.js test runner
const subtleWithTiming = crypto.subtle as SubtleCrypto & {
  timingSafeEqual?: (a: ArrayBuffer | ArrayBufferView, b: ArrayBuffer | ArrayBufferView) => boolean;
};
if (typeof subtleWithTiming.timingSafeEqual !== 'function') {
  subtleWithTiming.timingSafeEqual = (a, b) => {
    const bufA = ArrayBuffer.isView(a) ? Buffer.from(a.buffer, a.byteOffset, a.byteLength) : Buffer.from(a);
    const bufB = ArrayBuffer.isView(b) ? Buffer.from(b.buffer, b.byteOffset, b.byteLength) : Buffer.from(b);
    return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
  };
}

const EXPECTED_IDS = [
  'dog',
  'cat',
  'bird',
  'capybara',
  'fox',
  'red_panda',
  'pigeon',
  'owl',
  'bat',
  'hamster',
] as const;

// Minimal in-memory Cloudflare D1, KV, Cache, and RateLimit mocks for end-to-end Worker verification
function createMockEnv() {
  const users = new Map<string, Record<string, unknown>>([
    [
      'usr-bird-owner',
      {
        id: 'usr-bird-owner',
        email: 'birdfan@chatfxp.com',
        full_name: 'Bird Fan',
        display_name: 'Bird Fan',
        username: 'birdfan',
        dob: '1995-05-05',
        alt_nickname: '',
        use_alt_nickname_default: 0,
        auth_provider: 'email_otp',
        role: 'user',
        city: 'תל אביב-יפו',
        country: 'IL',
        avatar_url: '',
        bio: '',
        interests_json: '[]',
        password_hash: '',
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-01T00:00:00.000Z',
        is_active: 1,
        onboarding_completed: 1,
        preferred_topics_json: '[]',
      },
    ],
  ]);

  const companionRows = new Map<string, Record<string, unknown>>();
  const kvStore = new Map<string, string>();

  const DB = {
    prepare(sql: string) {
      let bound: unknown[] = [];
      const stmt = {
        bind(...args: unknown[]) {
          bound = args;
          return stmt;
        },
        async run() {
          if (sql.includes('CREATE TABLE IF NOT EXISTS user_companions')) {
            return { success: true };
          }
          if (sql.includes('INSERT INTO user_companions')) {
            const [
              user_id,
              companion_id,
              xp,
              level,
              combo,
              last_catch_at_ms,
              quiet_mode,
              pet_count,
              ball_count,
              mango_count,
              last_action,
              last_interaction_at,
              created_at,
              updated_at,
            ] = bound;
            companionRows.set(String(user_id), {
              user_id,
              companion_id,
              xp,
              level,
              combo,
              last_catch_at_ms,
              quiet_mode,
              pet_count,
              ball_count,
              mango_count,
              last_action,
              last_interaction_at,
              created_at,
              updated_at,
            });
            return { success: true };
          }
          return { success: true };
        },
        async first<T = Record<string, unknown>>() {
          if (sql.includes('FROM users WHERE id = ?')) {
            return (users.get(String(bound[0])) ?? null) as T | null;
          }
          if (sql.includes('FROM user_companions')) {
            return (companionRows.get(String(bound[0])) ?? null) as T | null;
          }
          return null;
        },
        async all<T = Record<string, unknown>>() {
          return { results: [] as T[] };
        },
      };
      return stmt;
    },
  };

  const FEED_CACHE = {
    async get(key: string) {
      return kvStore.get(key) ?? null;
    },
    async put(key: string, value: string) {
      kvStore.set(key, value);
    },
  };

  const USER_LIMITER = {
    async limit() {
      return { success: true };
    },
  };

  const env = {
    ENV: 'test',
    SESSION_SECRET: 'test-session-secret-key-at-least-32-chars',
    ALLOWED_ORIGIN: 'https://chatfxp.com',
    DB,
    FEED_CACHE,
    USER_LIMITER,
  } as unknown as Env;

  const ctx = {
    waitUntil(p: Promise<unknown>) {
      void p;
    },
    passThroughOnException() {},
  } as unknown as ExecutionContext;

  return { env, ctx, companionRows, kvStore };
}

function installMockCaches() {
  const store = new Map<string, Response>();
  const defaultCache = {
    async match(req: Request | string) {
      const key = typeof req === 'string' ? req : req.url;
      const found = store.get(key);
      return found ? found.clone() : undefined;
    },
    async put(req: Request | string, res: Response) {
      const key = typeof req === 'string' ? req : req.url;
      store.set(key, res.clone());
    },
    async delete(req: Request | string) {
      const key = typeof req === 'string' ? req : req.url;
      return store.delete(key);
    },
  };
  (globalThis as unknown as { caches: { default: typeof defaultCache } }).caches = {
    default: defaultCache,
  };
  return store;
}

test('1. Companion registry preserves all 6 existing IDs and adds pigeon, owl, bat, hamster', () => {
  assert.deepEqual([...COMPANION_IDS], [...EXPECTED_IDS]);
  assert.equal(COMPANION_SPECS.length, 10);

  // Verify the 4 newly added companions and their Hebrew labels
  assert.equal(COMPANION_BY_ID.pigeon.shortLabelHe, 'יונה');
  assert.equal(COMPANION_BY_ID.owl.shortLabelHe, 'ינשוף');
  assert.equal(COMPANION_BY_ID.bat.shortLabelHe, 'עטלף');
  assert.equal(COMPANION_BY_ID.hamster.shortLabelHe, 'אוגר');

  // Verify bird and all legacy IDs remain intact
  assert.equal(COMPANION_BY_ID.bird.shortLabelHe, 'ציפור');
  assert.equal(COMPANION_BY_ID.red_panda.shortLabelHe, 'פנדה אדומה');
  assert.equal(COMPANION_BY_ID.capybara.shortLabelHe, 'קפיברה');

  for (const id of EXPECTED_IDS) {
    assert.equal(normalizeCompanionId(id), id);
    assert.equal(normalizeCompanionId(`  ${id.toUpperCase()}  `), id);
    assert.equal(COMPANION_BY_ID[id].assetUrl, `/api/companions/${id}/asset.svg`);
  }

  assert.equal(normalizeCompanionId(''), null);
  assert.equal(normalizeCompanionId('dragon'), null);
  assert.equal(normalizeCompanionId(null), null);
  assert.equal(normalizeCompanionId(undefined), null);
});

test('2. Action normalization supports Hebrew and English aliases for pet, ball, mango', () => {
  assert.equal(normalizeCompanionAction('pet'), 'pet');
  assert.equal(normalizeCompanionAction('cuddle'), 'pet');
  assert.equal(normalizeCompanionAction('ליטוף'), 'pet');

  assert.equal(normalizeCompanionAction('throw_ball'), 'throw_ball');
  assert.equal(normalizeCompanionAction('toy'), 'throw_ball');
  assert.equal(normalizeCompanionAction('זרוק כדור'), 'throw_ball');

  assert.equal(normalizeCompanionAction('throw_mango'), 'throw_mango');
  assert.equal(normalizeCompanionAction('mango'), 'throw_mango');
  assert.equal(normalizeCompanionAction('זרוק מנגו'), 'throw_mango');

  assert.equal(normalizeCompanionAction('invalid_action'), null);
  assert.equal(normalizeCompanionAction(''), null);
});

test('3. Bird companion is never nulled/dropped during pet, throw_ball, throw_mango, or level-up', () => {
  let state = createDefaultCompanionState('bird', '2026-12-29T00:00:00.000Z');
  assert.equal(state.companionId, 'bird');

  // Set XP right below level 2 threshold (36 / 40)
  const preLevel = mergeCompanionStateUpdate(state, { xp: 36 });
  assert.equal(preLevel.ok, true);
  if (!preLevel.ok) return;
  state = preLevel.state;
  assert.equal(state.companionId, 'bird');
  assert.equal(state.level, 1);

  const t0 = 1_700_000_000_000;

  // Action 1: ליטוף (pet) -> +4 XP -> hits exact 40 XP boundary -> Level 2!
  const rPet = applyCompanionInteraction(state, { action: 'ליטוף' }, t0);
  assert.equal(rPet.ok, true);
  if (!rPet.ok) return;
  assert.equal(rPet.state.companionId, 'bird');
  assert.equal(rPet.state.petId, 'bird');
  assert.equal(rPet.interaction.xpAwarded, 4);
  assert.equal(rPet.state.xp, 40);
  assert.equal(rPet.state.level, 2);
  assert.equal(rPet.interaction.leveledUp, true);
  assert.equal(rPet.interaction.levelsGained, 1);
  assert.equal(rPet.state.interactions.pet, 1);
  state = rPet.state;

  // Action 2: זרוק כדור (throw_ball) -> +8 XP -> 48 XP, combo x1
  const rBall = applyCompanionInteraction(state, { action: 'זרוק כדור' }, t0 + 1000);
  assert.equal(rBall.ok, true);
  if (!rBall.ok) return;
  assert.equal(rBall.state.companionId, 'bird');
  assert.equal(rBall.interaction.xpAwarded, 8);
  assert.equal(rBall.state.xp, 48);
  assert.equal(rBall.state.combo, 1);
  assert.equal(rBall.state.interactions.throw_ball, 1);
  state = rBall.state;

  // Action 3: זרוק מנגו (throw_mango) -> +8 XP -> 56 XP, combo x2
  const rMango1 = applyCompanionInteraction(state, { action: 'זרוק מנגו' }, t0 + 2500);
  assert.equal(rMango1.ok, true);
  if (!rMango1.ok) return;
  assert.equal(rMango1.state.companionId, 'bird');
  assert.equal(rMango1.state.xp, 56);
  assert.equal(rMango1.state.combo, 2);
  state = rMango1.state;

  // Action 4: זרוק מנגו (combo x3!) -> +12 XP -> 68 XP
  const rMango2 = applyCompanionInteraction(state, { action: 'mango' }, t0 + 4000);
  assert.equal(rMango2.ok, true);
  if (!rMango2.ok) return;
  assert.equal(rMango2.state.companionId, 'bird');
  assert.equal(rMango2.interaction.xpAwarded, 12);
  assert.equal(rMango2.state.xp, 68);
  assert.equal(rMango2.state.combo, 3);
  state = rMango2.state;

  // Action 5: זרוק כדור (combo x4!) -> +12 XP -> 80 XP -> Level 3!
  const rBall2 = applyCompanionInteraction(state, { action: 'toy' }, t0 + 5000);
  assert.equal(rBall2.ok, true);
  if (!rBall2.ok) return;
  assert.equal(rBall2.state.companionId, 'bird');
  assert.equal(rBall2.state.xp, 80);
  assert.equal(rBall2.state.level, 3);
  assert.equal(rBall2.interaction.leveledUp, true);
  assert.equal(rBall2.state.levelInfo.xpInLevel, 0);
  assert.equal(rBall2.state.levelInfo.xpToNextLevel, COMPANION_XP_PER_LEVEL);
});

test('4. Backward-compatible hydration preserves saved bird, XP, level, and quietMode (מצב שקט)', () => {
  // Legacy D1-like row with saved bird, quiet_mode=1, XP=95, and missing newer counter fields
  const hydrated = hydrateCompanionState({
    companion_id: 'bird',
    xp: 95,
    quiet_mode: 1,
  });
  assert.equal(hydrated.companionId, 'bird');
  assert.equal(hydrated.petId, 'bird');
  assert.equal(hydrated.xp, 95);
  assert.equal(hydrated.level, 3);
  assert.equal(hydrated.levelInfo.xpInLevel, 15);
  assert.equal(hydrated.quietMode, true);
  assert.equal(hydrated.petVisible, false);
  assert.deepEqual(hydrated.interactions, { pet: 0, throw_ball: 0, throw_mango: 0 });

  // Legacy record with petVisible=false and level=4 without XP should never downgrade level
  const legacyLevelOnly = hydrateCompanionState({
    petId: 'bird',
    level: 4,
    petVisible: false,
  });
  assert.equal(legacyLevelOnly.companionId, 'bird');
  assert.equal(legacyLevelOnly.level, 4);
  assert.equal(legacyLevelOnly.xp, 120);
  assert.equal(legacyLevelOnly.quietMode, true);
  assert.equal(legacyLevelOnly.petVisible, false);

  // Partial update toggling quietMode must keep bird & XP intact
  const toggled = mergeCompanionStateUpdate(hydrated, { quietMode: false });
  assert.equal(toggled.ok, true);
  if (!toggled.ok) return;
  assert.equal(toggled.state.companionId, 'bird');
  assert.equal(toggled.state.xp, 95);
  assert.equal(toggled.state.level, 3);
  assert.equal(toggled.state.quietMode, false);
  assert.equal(toggled.state.petVisible, true);

  // Legacy mergeMaxXp=true never overwrites higher server XP with smaller client XP
  const synced = mergeCompanionStateUpdate(hydrated, { xp: 20, mergeMaxXp: true });
  assert.equal(synced.ok, true);
  if (!synced.ok) return;
  assert.equal(synced.state.xp, 95);
  assert.equal(synced.state.companionId, 'bird');
});

test('5. End-to-end API Worker: D1 auth persistence for bird + all 4 new companions + validation errors', async () => {
  resetCompanionsTableReadyForTests();
  const { env, ctx, companionRows } = createMockEnv();
  const token = await signSessionToken(
    { sub: 'usr-bird-owner', email: 'birdfan@chatfxp.com', role: 'user' },
    env,
  );
  const authHeaders = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  // Seed legacy saved bird state in D1 directly
  companionRows.set('usr-bird-owner', {
    user_id: 'usr-bird-owner',
    companion_id: 'bird',
    xp: 36,
    level: 1,
    combo: 0,
    last_catch_at_ms: 0,
    quiet_mode: 1,
    pet_count: 2,
    ball_count: 1,
    mango_count: 3,
    last_action: 'throw_mango',
    last_interaction_at: '2026-12-28T12:00:00.000Z',
    created_at: '2026-12-20T00:00:00.000Z',
    updated_at: '2026-12-28T12:00:00.000Z',
  });

  // GET /api/companions/state preserves saved bird + quietMode + XP
  const getRes = await apiWorker.fetch(
    new Request('https://chatfxp.com/api/companions/state', { headers: authHeaders }),
    env,
    ctx,
  );
  assert.equal(getRes.status, 200);
  assert.match(getRes.headers.get('Cache-Control') || '', /no-store/);
  const getBody = (await getRes.json()) as { ok: boolean; state: { companionId: string; xp: number; quietMode: boolean } };
  assert.equal(getBody.ok, true);
  assert.equal(getBody.state.companionId, 'bird');
  assert.equal(getBody.state.xp, 36);
  assert.equal(getBody.state.quietMode, true);

  // POST /api/companions/interact (throw_mango) triggers level-up 1 -> 2 and preserves bird!
  const interactRes = await apiWorker.fetch(
    new Request('https://chatfxp.com/api/companions/interact', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ action: 'זרוק מנגו' }),
    }),
    env,
    ctx,
  );
  assert.equal(interactRes.status, 200);
  assert.match(interactRes.headers.get('Cache-Control') || '', /no-store/);
  const interactBody = (await interactRes.json()) as {
    ok: boolean;
    interaction: { leveledUp: boolean; newLevel: number; companionId: string; xpAwarded: number };
    state: { companionId: string; xp: number; level: number; quietMode: boolean };
  };
  assert.equal(interactBody.ok, true);
  assert.equal(interactBody.interaction.companionId, 'bird');
  assert.equal(interactBody.interaction.leveledUp, true);
  assert.equal(interactBody.interaction.newLevel, 2);
  assert.equal(interactBody.state.companionId, 'bird');
  assert.equal(interactBody.state.xp, 44);
  assert.equal(interactBody.state.quietMode, true);

  // Invalid companion ID must return 400 and NOT overwrite bird in D1
  const invalidRes = await apiWorker.fetch(
    new Request('https://chatfxp.com/api/companions/state', {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ companionId: 'unicorn' }),
    }),
    env,
    ctx,
  );
  assert.equal(invalidRes.status, 400);
  assert.equal(companionRows.get('usr-bird-owner')?.companion_id, 'bird');

  // Switch cleanly through all 4 new companions: pigeon, owl, bat, hamster
  for (const nextId of ['pigeon', 'owl', 'bat', 'hamster'] as const) {
    const putRes = await apiWorker.fetch(
      new Request('https://chatfxp.com/api/companions/state', {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({ companionId: nextId }),
      }),
      env,
      ctx,
    );
    assert.equal(putRes.status, 200);
    const putBody = (await putRes.json()) as {
      ok: boolean;
      state: { companionId: string; xp: number; level: number; quietMode: boolean };
    };
    assert.equal(putBody.ok, true);
    assert.equal(putBody.state.companionId, nextId);
    // XP, level, and quietMode remain intact across companion switches
    assert.equal(putBody.state.xp, 44);
    assert.equal(putBody.state.level, 2);
    assert.equal(putBody.state.quietMode, true);
  }
});

test('6. Edge Worker routing, non-stale cache headers, and zero-404 companion assets', async () => {
  resetCompanionsTableReadyForTests();
  const cacheStore = installMockCaches();
  const { env: apiEnv, ctx } = createMockEnv();

  const edgeEnv = {
    AI: { async run() { return { response: 'ok' }; } },
    ROOT_DOMAIN: 'chatfxp.com',
    API_SERVICE: {
      fetch(req: Request) {
        return apiWorker.fetch(req, apiEnv, ctx);
      },
    },
    ASSETS: {
      // Simulate Cloudflare SPA fallback returning HTML for missing static companion files
      async fetch() {
        return new Response('<!doctype html><html><head><title>SPA</title></head><body></body></html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      },
    },
  };

  // Catalog GET returns all 10 IDs with short public cache + X-Robots-Tag noindex
  const catRes = await edgeWorker.fetch(new Request('https://chatfxp.com/api/companions'), edgeEnv, ctx);
  assert.equal(catRes.status, 200);
  assert.equal(catRes.headers.get('X-Robots-Tag'), 'noindex, nofollow');
  assert.match(catRes.headers.get('Cache-Control') || '', /max-age=60/);
  const catBody = (await catRes.json()) as { ok: boolean; supportedIds: string[] };
  assert.deepEqual(catBody.supportedIds, [...EXPECTED_IDS]);

  // Every one of the 10 companions returns 200 metadata AND 200 SVG asset (no 404s)
  for (const id of EXPECTED_IDS) {
    const metaRes = await edgeWorker.fetch(new Request(`https://chatfxp.com/api/companions/${id}`), edgeEnv, ctx);
    assert.equal(metaRes.status, 200, `Expected 200 metadata for ${id}`);

    const svgRes = await edgeWorker.fetch(
      new Request(`https://chatfxp.com/api/companions/${id}/asset.svg`),
      edgeEnv,
      ctx,
    );
    assert.equal(svgRes.status, 200, `Expected 200 SVG for ${id}`);
    assert.match(svgRes.headers.get('Content-Type') || '', /image\/svg\+xml/);
  }

  // Static companion fallback /companions/pigeon.svg resolves to SVG instead of SPA HTML
  const staticFallbackSvg = await edgeWorker.fetch(
    new Request('https://chatfxp.com/companions/pigeon.svg'),
    edgeEnv,
    ctx,
  );
  assert.equal(staticFallbackSvg.status, 200);
  assert.match(staticFallbackSvg.headers.get('Content-Type') || '', /image\/svg\+xml/);

  // Missing unknown companion static asset returns clean 404 JSON (never SPA HTML)
  const missingStatic = await edgeWorker.fetch(
    new Request('https://chatfxp.com/companions/unknown-pet.svg'),
    edgeEnv,
    ctx,
  );
  assert.equal(missingStatic.status, 404);
  assert.match(missingStatic.headers.get('Content-Type') || '', /application\/json/);

  // Guest session state write + read is NEVER cached at edge (no stale JSON!)
  const sid = 'guest-session-123456';
  const putGuest = await edgeWorker.fetch(
    new Request('https://chatfxp.com/api/companions/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'X-Session-Id': sid },
      body: JSON.stringify({ companionId: 'bird', xp: 24, quietMode: false }),
    }),
    edgeEnv,
    ctx,
  );
  assert.equal(putGuest.status, 200);
  assert.match(putGuest.headers.get('Cache-Control') || '', /no-store/);

  const read1 = await edgeWorker.fetch(
    new Request(`https://chatfxp.com/api/companions/state?sessionId=${sid}`),
    edgeEnv,
    ctx,
  );
  assert.equal(read1.status, 200);
  assert.match(read1.headers.get('Cache-Control') || '', /no-store/);
  assert.equal(read1.headers.get('X-Edge-Cache'), null);
  const read1Body = (await read1.json()) as { state: { companionId: string; xp: number } };
  assert.equal(read1Body.state.companionId, 'bird');
  assert.equal(read1Body.state.xp, 24);

  // Mutate via interact and confirm immediate read returns updated XP (never stale)
  await edgeWorker.fetch(
    new Request('https://chatfxp.com/api/companions/interact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Session-Id': sid },
      body: JSON.stringify({ action: 'throw_ball' }),
    }),
    edgeEnv,
    ctx,
  );
  const read2 = await edgeWorker.fetch(
    new Request(`https://chatfxp.com/api/companions/state?sessionId=${sid}`),
    edgeEnv,
    ctx,
  );
  const read2Body = (await read2.json()) as { state: { companionId: string; xp: number } };
  assert.equal(read2Body.state.companionId, 'bird');
  assert.equal(read2Body.state.xp, 32);

  // Confirm /api/companions/state was never placed in caches.default
  for (const key of cacheStore.keys()) {
    assert.equal(key.includes('/api/companions/state'), false);
    assert.equal(key.includes('/api/companions/interact'), false);
  }
});

test('7. computeCompanionLevelInfo handles edge inputs safely', () => {
  assert.deepEqual(computeCompanionLevelInfo(-10), {
    totalXp: 0,
    level: 1,
    xpInLevel: 0,
    xpPerLevel: 40,
    xpToNextLevel: 40,
    progressPct: 0,
  });
  assert.equal(computeCompanionLevelInfo(Number.NaN).level, 1);
  assert.equal(computeCompanionLevelInfo(39).level, 1);
  assert.equal(computeCompanionLevelInfo(40).level, 2);
  assert.equal(computeCompanionLevelInfo(125).level, 4);
  assert.equal(computeCompanionLevelInfo(125).xpInLevel, 5);
});
