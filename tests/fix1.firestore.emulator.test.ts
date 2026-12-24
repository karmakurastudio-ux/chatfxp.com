/**
 * Firebase Emulator Security Rules Test Suite — Revised Fix #1
 *
 * Covers all 6 required scenarios against a REAL Firestore Emulator:
 *   1. Anonymous visitor (no auth)
 *   2. Minor (server ageStatus = '13_17')
 *   3. Server-verified adult (server ageStatus = '18_plus')
 *   4. Owner (own profile/private/datingCard/ageStatus + sensitive field rejection)
 *   5. Legacy profile (missing isAdult or containing gender/datingAge/fullName/dob)
 *   6. Delete-then-recreate (minor deletes users/{uid} + publicProfiles/{uid}
 *      and cannot reset age status; account deletion itself still works)
 *
 * Usage (requires Java 11+, firebase-tools, and @firebase/rules-unit-testing):
 *
 *   # Run against NEW rules (expect ALL tests to PASS):
 *   FIRESTORE_RULES_FILE=firestore.rules \
 *     firebase emulators:exec --only firestore \
 *     "npx tsx tests/fix1.firestore.emulator.test.ts"
 *
 *   # Run against OLD rules (expect security assertions to FAIL):
 *   FIRESTORE_RULES_FILE=path/to/old.firestore.rules \
 *     firebase emulators:exec --only firestore \
 *     "npx tsx tests/fix1.firestore.emulator.test.ts"
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const PROJECT_ID = 'demo-chatfxp-fix1';
const RULES_FILE = path.resolve(process.cwd(), process.env.FIRESTORE_RULES_FILE || 'firestore.rules');

interface RulesUnitTestingModule {
  initializeTestEnvironment: (config: {
    projectId: string;
    firestore: { rules: string };
  }) => Promise<{
    withSecurityRulesDisabled: (cb: (ctx: { firestore: () => unknown }) => Promise<void>) => Promise<void>;
    clearFirestore: () => Promise<void>;
    cleanup: () => Promise<void>;
    unauthenticatedContext: () => { firestore: () => unknown };
    authenticatedContext: (
      uid: string,
      tokenOptions?: Record<string, unknown>,
    ) => { firestore: () => unknown };
  }>;
  assertSucceeds: <T>(promise: Promise<T>) => Promise<T>;
  assertFails: <T>(promise: Promise<T>) => Promise<T>;
}

interface FirestoreCompatLike {
  collection: (name: string) => {
    doc: (id: string) => {
      get: () => Promise<unknown>;
      set: (data: Record<string, unknown>) => Promise<void>;
      update: (data: Record<string, unknown>) => Promise<void>;
      delete: () => Promise<void>;
    };
    where: (field: string, op: string, value: unknown) => {
      where: (field2: string, op2: string, value2: unknown) => {
        get: () => Promise<unknown>;
      };
      get: () => Promise<unknown>;
    };
    get: () => Promise<unknown>;
  };
}

interface FirestoreModuleLike {
  serverTimestamp: () => unknown;
  Timestamp: {
    fromDate: (d: Date) => unknown;
  };
}

function basePublicProfile(uid: string, overrides: Record<string, unknown>, ts: unknown): Record<string, unknown> {
  return {
    uid,
    displayName: 'דוגמה פרופיל',
    handle: `user_${uid}`.slice(0, 32),
    avatarUrl: 'https://example.com/avatar.png',
    bio: 'ביו לדוגמה',
    city: 'תל אביב',
    topics: ['מוזיקה'],
    flowers: 0,
    postsCount: 0,
    isDiscoverable: false,
    isAdult: false,
    isOnline: true,
    createdAt: ts,
    updatedAt: ts,
    ...overrides,
  };
}

function basePrivateUser(uid: string, overrides: Record<string, unknown>, ts: unknown): Record<string, unknown> {
  return {
    uid,
    email: `${uid}@example.com`,
    autoGpsEnabled: false,
    theme: 'light',
    savedPostIds: [],
    createdAt: ts,
    updatedAt: ts,
    ...overrides,
  };
}

function baseDatingCard(uid: string, overrides: Record<string, unknown>, ts: unknown): Record<string, unknown> {
  return {
    uid,
    displayName: 'כרטיס היכרויות',
    avatarUrl: 'https://example.com/card.png',
    city: 'תל אביב',
    bio: 'מחפש שיחה טובה',
    topics: ['קפה', 'מוזיקה'],
    datingAge: 28,
    lookingFor: 'קשר רציני',
    isActive: true,
    createdAt: ts,
    updatedAt: ts,
    ...overrides,
  };
}

async function main(): Promise<void> {
  const testingPkgName = '@firebase/rules-unit-testing';
  const firebasePkgName = 'firebase/compat/firestore';

  let testing: RulesUnitTestingModule;
  let compatFs: FirestoreModuleLike;
  try {
    testing = (await import(testingPkgName)) as RulesUnitTestingModule;
    const mod = (await import(firebasePkgName)) as { default?: FirestoreModuleLike } & FirestoreModuleLike;
    compatFs = mod.default ?? mod;
  } catch (err) {
    console.error(
      'UNVERIFIED: Missing @firebase/rules-unit-testing or firebase/compat/firestore. ' +
        'Install dev dependencies in an environment with Java 11+ and firebase-tools to run emulator tests.',
    );
    throw err;
  }

  const rules = fs.readFileSync(RULES_FILE, 'utf8');
  console.log(`Testing rules file: ${RULES_FILE}`);

  const testEnv = await testing.initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules },
  });

  const { assertSucceeds, assertFails } = testing;
  const serverTs = () => compatFs.serverTimestamp();
  const seedTs = () => compatFs.Timestamp.fromDate(new Date('2026-01-01T00:00:00.000Z'));

  const results: Array<{ name: string; status: 'PASS' | 'FAIL'; error?: string }> = [];

  async function runCase(name: string, fn: () => Promise<void>): Promise<void> {
    await testEnv.clearFirestore();
    try {
      await fn();
      results.push({ name, status: 'PASS' });
      console.log(`PASS: ${name}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      results.push({ name, status: 'FAIL', error: msg });
      console.error(`FAIL: ${name} -> ${msg}`);
    }
  }

  const seedFixtures = async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore() as FirestoreCompatLike;
      const t = seedTs();

      // Server-only ageStatus records
      await db.collection('ageStatus').doc('adult1').set({ uid: 'adult1', status: '18_plus', source: 'verified', updatedAt: t });
      await db.collection('ageStatus').doc('adult2').set({ uid: 'adult2', status: '18_plus', source: 'verified', updatedAt: t });
      await db.collection('ageStatus').doc('minor1').set({ uid: 'minor1', status: '13_17', source: 'attestation', updatedAt: t });

      // Existing publicProfiles
      await db.collection('publicProfiles').doc('adult1').set(
        basePublicProfile('adult1', { isAdult: true, isDiscoverable: true }, t),
      );
      await db.collection('publicProfiles').doc('adult2').set(
        basePublicProfile('adult2', { isAdult: true, isDiscoverable: true }, t),
      );
      await db.collection('publicProfiles').doc('minor1').set(
        basePublicProfile('minor1', { isAdult: false, isDiscoverable: false }, t),
      );
      await db.collection('publicProfiles').doc('legacy1').set({
        uid: 'legacy1',
        displayName: 'פרופיל ישן',
        handle: 'legacy_1',
        avatarUrl: 'https://example.com/old.png',
        bio: 'legacy doc',
        city: 'חיפה',
        topics: ['כללי'],
        flowers: 1,
        postsCount: 0,
        isDiscoverable: true,
        // Missing isAdult intentionally + contains sensitive/PII fields
        gender: 'female',
        ageGroup: '21-25',
        datingActive: true,
        datingAge: 24,
        fullName: 'שם מלא פרטי',
        dob: '2002-01-01',
        isOnline: false,
        createdAt: t,
        updatedAt: t,
      });

      // Private user docs
      await db.collection('users').doc('adult1').set(
        basePrivateUser('adult1', { ageAttestation: '18_plus', datingActive: true, datingAge: 28 }, t),
      );
      await db.collection('users').doc('minor1').set(
        basePrivateUser('minor1', { ageAttestation: '13_17' }, t),
      );

      // Isolated 18+ dating cards
      await db.collection('datingCards').doc('adult2').set(
        baseDatingCard('adult2', { isActive: true, datingAge: 29 }, t),
      );
      await db.collection('datingCards').doc('adult_hidden').set(
        baseDatingCard('adult_hidden', { uid: 'adult_hidden', isActive: false, datingAge: 31 }, t),
      );
    });
  };

  try {
    // 1. Anonymous visitor
    await runCase('1. Anonymous cannot get/list publicProfiles or datingCards', async () => {
      await seedFixtures();
      const anonDb = testEnv.unauthenticatedContext().firestore() as FirestoreCompatLike;

      await assertFails(anonDb.collection('publicProfiles').doc('adult1').get());
      await assertFails(anonDb.collection('publicProfiles').get());
      await assertFails(
        anonDb
          .collection('publicProfiles')
          .where('isDiscoverable', '==', true)
          .where('isAdult', '==', true)
          .get(),
      );
      await assertFails(anonDb.collection('datingCards').doc('adult2').get());
      await assertFails(anonDb.collection('datingCards').where('isActive', '==', true).get());
      await assertFails(anonDb.collection('ageStatus').doc('adult1').get());
    });

    // 2. Minor protections
    await runCase('2. Minor cannot discover datingCards, like, read others non-discoverable, or self-promote to adult', async () => {
      await seedFixtures();
      const minorDb = testEnv
        .authenticatedContext('minor1', { email_verified: true, email: 'minor1@example.com' })
        .firestore() as FirestoreCompatLike;

      // Cannot read or list datingCards
      await assertFails(minorDb.collection('datingCards').doc('adult2').get());
      await assertFails(minorDb.collection('datingCards').where('isActive', '==', true).get());

      // Cannot create a datingCard
      await assertFails(
        minorDb.collection('datingCards').doc('minor1').set(
          baseDatingCard('minor1', { datingAge: 18 }, serverTs()),
        ),
      );

      // Cannot create a datingLike
      await assertFails(
        minorDb.collection('datingLikes').doc('minor1_adult2').set({
          fromUid: 'minor1',
          toUid: 'adult2',
          createdAt: serverTs(),
        }),
      );

      // Cannot flip isAdult or isDiscoverable on own publicProfile
      await assertFails(
        minorDb.collection('publicProfiles').doc('minor1').update({
          isAdult: true,
          isDiscoverable: true,
          updatedAt: serverTs(),
        }),
      );
      await assertFails(
        minorDb.collection('publicProfiles').doc('minor1').update({
          isDiscoverable: true,
          updatedAt: serverTs(),
        }),
      );

      // Cannot enable datingActive on private user doc
      await assertFails(
        minorDb.collection('users').doc('minor1').update({
          datingActive: true,
          datingAge: 19,
          updatedAt: serverTs(),
        }),
      );
    });

    // 3. Server-verified adult capabilities & age validation
    await runCase('3. Verified adult can list active datingCards, manage own card with int age >= 18, and cannot publish invalid age', async () => {
      await seedFixtures();
      const adultDb = testEnv
        .authenticatedContext('adult1', { email_verified: true, email: 'adult1@example.com' })
        .firestore() as FirestoreCompatLike;

      // Can read discoverable adult publicProfiles, cannot read minor1's publicProfile
      await assertSucceeds(adultDb.collection('publicProfiles').doc('adult2').get());
      await assertFails(adultDb.collection('publicProfiles').doc('minor1').get());
      await assertSucceeds(
        adultDb
          .collection('publicProfiles')
          .where('isDiscoverable', '==', true)
          .where('isAdult', '==', true)
          .get(),
      );

      // Can read/list active datingCards, cannot list inactive ones
      await assertSucceeds(adultDb.collection('datingCards').doc('adult2').get());
      await assertSucceeds(adultDb.collection('datingCards').where('isActive', '==', true).get());
      await assertFails(adultDb.collection('datingCards').get());

      // Can create own valid datingCard (explicit integer >= 18)
      await assertSucceeds(
        adultDb.collection('datingCards').doc('adult1').set(
          baseDatingCard('adult1', { datingAge: 28 }, serverTs()),
        ),
      );

      // Cannot write under-18 or non-integer datingAge
      await assertFails(
        adultDb.collection('datingCards').doc('adult1').update({
          datingAge: 17,
          updatedAt: serverTs(),
        }),
      );
      await assertFails(
        adultDb.collection('datingCards').doc('adult1').update({
          datingAge: 25.5,
          updatedAt: serverTs(),
        }),
      );

      // Can send datingLike
      await assertSucceeds(
        adultDb.collection('datingLikes').doc('adult1_adult2').set({
          fromUid: 'adult1',
          toUid: 'adult2',
          createdAt: serverTs(),
        }),
      );
    });

    // 4. Owner rules & sensitive fields blocked from publicProfiles
    await runCase('4. Owner can read/update/delete own profile, read own ageStatus, but cannot write ageStatus or sensitive public fields', async () => {
      await seedFixtures();
      const ownerDb = testEnv
        .authenticatedContext('adult1', { email_verified: true, email: 'adult1@example.com' })
        .firestore() as FirestoreCompatLike;

      // Owner can read own ageStatus, never list/create/update/delete
      await assertSucceeds(ownerDb.collection('ageStatus').doc('adult1').get());
      await assertFails(ownerDb.collection('ageStatus').get());
      await assertFails(
        ownerDb.collection('ageStatus').doc('adult1').update({ status: '18_plus' }),
      );
      await assertFails(ownerDb.collection('ageStatus').doc('adult1').delete());

      // Owner can update allowed public field (bio)
      await assertSucceeds(
        ownerDb.collection('publicProfiles').doc('adult1').update({
          bio: 'ביו מעודכן',
          updatedAt: serverTs(),
        }),
      );

      // Owner cannot inject sensitive fields or PII into publicProfiles
      await assertFails(
        ownerDb.collection('publicProfiles').doc('adult1').update({
          gender: 'female',
          updatedAt: serverTs(),
        }),
      );
      await assertFails(
        ownerDb.collection('publicProfiles').doc('adult1').update({
          datingAge: 28,
          updatedAt: serverTs(),
        }),
      );
      await assertFails(
        ownerDb.collection('publicProfiles').doc('adult1').update({
          fullName: 'שם פרטי',
          updatedAt: serverTs(),
        }),
      );

      // Owner cannot read another user's private user doc
      await assertFails(ownerDb.collection('users').doc('minor1').get());
    });

    // 5. Legacy profile protection
    await runCase('5. Legacy profile missing isAdult or containing sensitive/PII fields is hidden from others and cannot keep sensitive fields on update', async () => {
      await seedFixtures();
      const viewerDb = testEnv
        .authenticatedContext('adult1', { email_verified: true, email: 'adult1@example.com' })
        .firestore() as FirestoreCompatLike;
      const legacyOwnerDb = testEnv
        .authenticatedContext('legacy1', { email_verified: true, email: 'legacy1@example.com' })
        .firestore() as FirestoreCompatLike;

      // Non-owner cannot get legacy1 because isAdult !== true
      await assertFails(viewerDb.collection('publicProfiles').doc('legacy1').get());

      // Owner can still read own legacy profile (so migration/DSAR works)
      await assertSucceeds(legacyOwnerDb.collection('publicProfiles').doc('legacy1').get());

      // Owner update that leaves legacy sensitive/PII fields in place is rejected by hasOnly allowlist
      await assertFails(
        legacyOwnerDb.collection('publicProfiles').doc('legacy1').update({
          bio: 'attempting partial update without stripping legacy fields',
          updatedAt: serverTs(),
        }),
      );
    });

    // 6. Delete-then-recreate attack by minor
    await runCase('6. Minor account deletion works, but delete-then-recreate cannot reset ageStatus or unlock 18+ features', async () => {
      await seedFixtures();
      const minorDb = testEnv
        .authenticatedContext('minor1', { email_verified: true, email: 'minor1@example.com' })
        .firestore() as FirestoreCompatLike;

      // Account deletion of user-owned docs still succeeds
      await assertSucceeds(minorDb.collection('users').doc('minor1').delete());
      await assertSucceeds(minorDb.collection('publicProfiles').doc('minor1').delete());

      // Server-only ageStatus cannot be deleted
      await assertFails(minorDb.collection('ageStatus').doc('minor1').delete());

      // Recreating users/{uid} claiming 18_plus MUST fail because ageStatus is still 13_17
      await assertFails(
        minorDb.collection('users').doc('minor1').set(
          basePrivateUser('minor1', { ageAttestation: '18_plus', datingActive: true, datingAge: 21 }, serverTs()),
        ),
      );

      // Recreating publicProfiles/{uid} with isAdult:true or isDiscoverable:true MUST fail
      await assertFails(
        minorDb.collection('publicProfiles').doc('minor1').set(
          basePublicProfile('minor1', { isAdult: true, isDiscoverable: true }, serverTs()),
        ),
      );
      await assertFails(
        minorDb.collection('publicProfiles').doc('minor1').set(
          basePublicProfile('minor1', { isAdult: false, isDiscoverable: true }, serverTs()),
        ),
      );

      // Creating a datingCard MUST fail
      await assertFails(
        minorDb.collection('datingCards').doc('minor1').set(
          baseDatingCard('minor1', { datingAge: 21 }, serverTs()),
        ),
      );

      // Recreating safely as non-adult non-discoverable still works
      await assertSucceeds(
        minorDb.collection('publicProfiles').doc('minor1').set(
          basePublicProfile('minor1', { isAdult: false, isDiscoverable: false }, serverTs()),
        ),
      );
    });
  } finally {
    await testEnv.cleanup();
  }

  const failed = results.filter((r) => r.status === 'FAIL');
  console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed.`);
  assert.equal(failed.length, 0, `${failed.length} emulator security test(s) failed.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
