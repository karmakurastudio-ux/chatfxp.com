/**
 * Safe Migration: publicProfiles -> users + ageStatus + datingCards (Fix #1)
 *
 * Defaults strictly to DRY RUN. Pass `--apply` explicitly to mutate Firestore.
 *
 * What it does per uid:
 * 1. Strips sensitive & accidental PII fields from `publicProfiles/{uid}`:
 *    gender, ageGroup, datingActive, datingAge, datingLookingFor,
 *    fullName, dob, username, altNickname, useAltNicknameDefault.
 * 2. Copies schema-valid demographic/dating fields into `users/{uid}` (without
 *    overwriting newer private values) and captures legacy onboarding PII into
 *    a separate migration archive payload (so `users/{uid}` stays within the
 *    `isValidPrivateUser` allowlist).
 * 3. Resolves `isAdult` strictly from stored server `ageStatus/{uid}.status`
 *    or stored `users/{uid}.ageAttestation` (`'18_plus'` only). Missing,
 *    invalid, or `'13_17'` => `isAdult: false` and `isDiscoverable: false`.
 * 4. Seeds server-only `ageStatus/{uid}` when missing (never overwrites an
 *    existing valid server `ageStatus`).
 * 5. Creates `datingCards/{uid}` ONLY when resolved status is `'18_plus'`,
 *    `datingActive === true`, and `datingAge` is an explicit integer 18..99.
 *    Never invents or defaults an age.
 *
 * Usage:
 *   npx tsx scripts/migrate-public-profiles.ts          # dry-run (default)
 *   npx tsx scripts/migrate-public-profiles.ts --dry-run
 *   npx tsx scripts/migrate-public-profiles.ts --apply  # requires IAM creds
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export type ResolvedAgeStatus = '18_plus' | '13_17' | 'unknown';

export const SENSITIVE_PUBLIC_FIELDS = [
  'gender',
  'ageGroup',
  'datingActive',
  'datingAge',
  'datingLookingFor',
] as const;

export const LEGACY_PII_PUBLIC_FIELDS = [
  'fullName',
  'dob',
  'username',
  'altNickname',
  'useAltNicknameDefault',
] as const;

export const ALL_STRIPPED_PUBLIC_FIELDS = [
  ...SENSITIVE_PUBLIC_FIELDS,
  ...LEGACY_PII_PUBLIC_FIELDS,
] as const;

const VALID_GENDERS = new Set(['unspecified', 'female', 'male', 'other']);
const VALID_AGE_GROUPS = new Set(['14-18', '18-21', '21-25', '25+']);

export interface MigrationInput {
  uid: string;
  publicProfile: Record<string, unknown>;
  privateUser?: Record<string, unknown> | null;
  existingAgeStatus?: Record<string, unknown> | null;
}

export interface MigrationPlan {
  uid: string;
  resolvedAgeStatus: ResolvedAgeStatus;
  publicProfileDeleteFields: string[];
  publicProfileUpdate: {
    isAdult: boolean;
    isDiscoverable?: false;
  };
  privateUserPatch: Record<string, unknown>;
  privatePiiArchive: Record<string, unknown> | null;
  ageStatusWrite: {
    uid: string;
    status: ResolvedAgeStatus;
    source: 'migration_from_attestation' | 'migration_unknown';
  } | null;
  datingCardWrite: {
    uid: string;
    displayName: string;
    avatarUrl: string;
    city: string;
    bio: string;
    topics: string[];
    datingAge: number;
    lookingFor: string;
    isActive: boolean;
  } | null;
  warnings: string[];
}

function isValidAdultIntegerAge(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 18 && value <= 99;
}

function asTrimmedString(value: unknown, maxLen: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLen) : '';
}

function asStringList(value: unknown, maxItems: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, 80))
    .slice(0, maxItems);
}

/**
 * Pure, deterministic planner used by both dry-run/apply CLI and offline tests.
 */
export function planProfileMigration(input: MigrationInput): MigrationPlan {
  const { uid, publicProfile, privateUser, existingAgeStatus } = input;
  const warnings: string[] = [];

  // 1. Identify fields to delete from publicProfiles/{uid}
  const publicProfileDeleteFields = ALL_STRIPPED_PUBLIC_FIELDS.filter(
    (field) => Object.prototype.hasOwnProperty.call(publicProfile, field),
  );

  // 2. Resolve authoritative age status strictly from stored server status or stored attestation
  const serverStatusRaw = existingAgeStatus?.status;
  const hasValidServerStatus =
    serverStatusRaw === '18_plus' ||
    serverStatusRaw === '13_17' ||
    serverStatusRaw === 'unknown';

  const storedAttestation = privateUser?.ageAttestation;
  let resolvedAgeStatus: ResolvedAgeStatus;
  let ageStatusWrite: MigrationPlan['ageStatusWrite'] = null;

  if (hasValidServerStatus) {
    resolvedAgeStatus = serverStatusRaw;
    // Never overwrite a valid existing server-only ageStatus record.
    if (serverStatusRaw === '13_17' && storedAttestation === '18_plus') {
      warnings.push('Conflict: existing server ageStatus is 13_17 while private ageAttestation is 18_plus; keeping 13_17.');
    }
  } else if (storedAttestation === '18_plus') {
    resolvedAgeStatus = '18_plus';
    ageStatusWrite = {
      uid,
      status: '18_plus',
      source: 'migration_from_attestation',
    };
  } else if (storedAttestation === '13_17') {
    resolvedAgeStatus = '13_17';
    ageStatusWrite = {
      uid,
      status: '13_17',
      source: 'migration_from_attestation',
    };
  } else {
    resolvedAgeStatus = 'unknown';
    ageStatusWrite = {
      uid,
      status: 'unknown',
      source: 'migration_unknown',
    };
    warnings.push('Missing or unrecognized ageAttestation; setting isAdult=false and isDiscoverable=false.');
  }

  const isAdult = resolvedAgeStatus === '18_plus';

  // 3. Build privateUserPatch (only schema-allowlisted users/{uid} fields)
  const privateUserPatch: Record<string, unknown> = {};

  if (
    typeof publicProfile.gender === 'string' &&
    VALID_GENDERS.has(publicProfile.gender) &&
    privateUser?.gender === undefined
  ) {
    privateUserPatch.gender = publicProfile.gender;
  }

  if (
    typeof publicProfile.ageGroup === 'string' &&
    VALID_AGE_GROUPS.has(publicProfile.ageGroup) &&
    privateUser?.ageGroup === undefined
  ) {
    privateUserPatch.ageGroup = publicProfile.ageGroup;
  }

  if (
    typeof publicProfile.datingLookingFor === 'string' &&
    privateUser?.datingLookingFor === undefined
  ) {
    privateUserPatch.datingLookingFor = publicProfile.datingLookingFor.trim().slice(0, 80);
  }

  // Only preserve adult integer dating ages; never invent or migrate minor dating ages into users.datingAge.
  const rawPubDatingAge = publicProfile.datingAge;
  const rawPrivDatingAge = privateUser?.datingAge;
  let effectiveDatingAge: number | undefined;
  if (isValidAdultIntegerAge(rawPrivDatingAge)) {
    effectiveDatingAge = rawPrivDatingAge;
  } else if (isValidAdultIntegerAge(rawPubDatingAge)) {
    effectiveDatingAge = rawPubDatingAge;
    if (isAdult) {
      privateUserPatch.datingAge = rawPubDatingAge;
    }
  } else if (rawPubDatingAge !== undefined) {
    warnings.push(`Ignoring invalid or under-18 legacy public datingAge (${String(rawPubDatingAge)}).`);
  }

  const legacyDatingActive =
    typeof privateUser?.datingActive === 'boolean'
      ? privateUser.datingActive
      : publicProfile.datingActive === true;

  if (!isAdult) {
    // Enforce datingActive=false for minors and unknown-age records.
    if (legacyDatingActive || privateUser?.datingActive === true) {
      privateUserPatch.datingActive = false;
      warnings.push('Deactivated datingActive because resolved age status is not 18_plus.');
    }
  } else if (legacyDatingActive) {
    if (effectiveDatingAge !== undefined) {
      if (privateUser?.datingActive === undefined) {
        privateUserPatch.datingActive = true;
      }
    } else {
      privateUserPatch.datingActive = false;
      warnings.push('Adult had datingActive=true without a valid stored integer datingAge (18..99); disabled instead of inventing an age.');
    }
  } else if (publicProfile.datingActive === false && privateUser?.datingActive === undefined) {
    privateUserPatch.datingActive = false;
  }

  // 4. Capture accidental legacy onboarding PII outside publicProfiles without breaking users/{uid} allowlist
  const piiEntries: Record<string, unknown> = {};
  for (const field of LEGACY_PII_PUBLIC_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(publicProfile, field)) {
      piiEntries[field] = publicProfile[field];
    }
  }
  const privatePiiArchive = Object.keys(piiEntries).length > 0 ? piiEntries : null;
  if (privatePiiArchive) {
    warnings.push(
      `Found legacy PII on publicProfiles (${Object.keys(privatePiiArchive).join(', ')}); stripping from public profile and isolating in privatePiiArchive.`,
    );
  }

  // 5. Public profile update
  const publicProfileUpdate: MigrationPlan['publicProfileUpdate'] = isAdult
    ? { isAdult: true }
    : { isAdult: false, isDiscoverable: false };

  // 6. Optional datingCards/{uid} creation (strictly 18+ opted-in with explicit valid integer age)
  let datingCardWrite: MigrationPlan['datingCardWrite'] = null;
  if (isAdult && legacyDatingActive && effectiveDatingAge !== undefined) {
    const displayName = asTrimmedString(publicProfile.displayName, 60);
    if (displayName.length >= 2) {
      datingCardWrite = {
        uid,
        displayName,
        avatarUrl: asTrimmedString(publicProfile.avatarUrl, 500),
        city: asTrimmedString(publicProfile.city, 60),
        bio: asTrimmedString(publicProfile.bio, 240),
        topics: asStringList(publicProfile.topics, 8),
        datingAge: effectiveDatingAge,
        lookingFor: asTrimmedString(
          privateUser?.datingLookingFor ?? publicProfile.datingLookingFor,
          80,
        ),
        isActive: true,
      };
    } else {
      warnings.push('Skipped datingCard creation because displayName is shorter than 2 characters.');
    }
  }

  return {
    uid,
    resolvedAgeStatus,
    publicProfileDeleteFields,
    publicProfileUpdate,
    privateUserPatch,
    privatePiiArchive,
    ageStatusWrite,
    datingCardWrite,
    warnings,
  };
}

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseConfig(): FirebaseAppletConfig {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const raw = fs.readFileSync(cfgPath, 'utf8');
  return JSON.parse(raw) as FirebaseAppletConfig;
}

async function runCli(): Promise<void> {
  const args = process.argv.slice(2);
  const apply = args.includes('--apply');
  const dryRun = !apply || args.includes('--dry-run');

  if (apply && args.includes('--dry-run')) {
    console.error('Refusing to run with both --apply and --dry-run.');
    process.exit(1);
  }

  const config = loadFirebaseConfig();
  console.log(
    JSON.stringify({
      mode: dryRun ? 'DRY_RUN' : 'APPLY',
      projectId: config.projectId,
      databaseId: config.firestoreDatabaseId ?? '(default)',
    }),
  );

  // Dynamically import firebase-admin so dry-run tooling and offline tests never load Admin SDK eagerly.
  const adminAppModule = 'firebase-admin/app';
  const adminFsModule = 'firebase-admin/firestore';
  const { initializeApp, getApps, applicationDefault } = (await import(adminAppModule)) as {
    initializeApp: (opts: Record<string, unknown>) => unknown;
    getApps: () => unknown[];
    applicationDefault: () => unknown;
  };
  const { getFirestore, FieldValue } = (await import(adminFsModule)) as {
    getFirestore: (databaseId?: string) => {
      collection: (name: string) => {
        get: () => Promise<{ docs: Array<{ id: string; data: () => Record<string, unknown> }> }>;
        doc: (id: string) => {
          get: () => Promise<{ exists: boolean; data: () => Record<string, unknown> | undefined }>;
        };
      };
      batch: () => {
        set: (ref: unknown, data: unknown, opts?: unknown) => void;
        update: (ref: unknown, data: unknown) => void;
        commit: () => Promise<void>;
      };
    };
    FieldValue: {
      delete: () => unknown;
      serverTimestamp: () => unknown;
    };
  };

  if (getApps().length === 0) {
    initializeApp({
      credential: applicationDefault(),
      projectId: config.projectId,
    });
  }

  const db = config.firestoreDatabaseId
    ? getFirestore(config.firestoreDatabaseId)
    : getFirestore();

  const publicSnap = await db.collection('publicProfiles').get();
  const plans: MigrationPlan[] = [];

  for (const docSnap of publicSnap.docs) {
    const uid = docSnap.id;
    const publicProfile = docSnap.data();
    const [privSnap, ageSnap] = await Promise.all([
      db.collection('users').doc(uid).get(),
      db.collection('ageStatus').doc(uid).get(),
    ]);
    plans.push(
      planProfileMigration({
        uid,
        publicProfile,
        privateUser: privSnap.exists ? (privSnap.data() ?? null) : null,
        existingAgeStatus: ageSnap.exists ? (ageSnap.data() ?? null) : null,
      }),
    );
  }

  const summary = {
    mode: dryRun ? 'DRY_RUN' : 'APPLY',
    scanned: plans.length,
    resolvedAdult: plans.filter((p) => p.resolvedAgeStatus === '18_plus').length,
    resolvedMinor: plans.filter((p) => p.resolvedAgeStatus === '13_17').length,
    resolvedUnknown: plans.filter((p) => p.resolvedAgeStatus === 'unknown').length,
    profilesWithStrippedFields: plans.filter((p) => p.publicProfileDeleteFields.length > 0).length,
    profilesWithLegacyPii: plans.filter((p) => p.privatePiiArchive !== null).length,
    ageStatusSeeds: plans.filter((p) => p.ageStatusWrite !== null).length,
    datingCardsToCreate: plans.filter((p) => p.datingCardWrite !== null).length,
    warningsCount: plans.reduce((acc, p) => acc + p.warnings.length, 0),
  };

  console.log(JSON.stringify({ summary, plans }, null, 2));

  if (dryRun) {
    console.log('DRY RUN complete — no Firestore documents were modified.');
    return;
  }

  // Apply in safe chunks (< 400 writes per batch, <= 500 Firestore limit)
  let batch = db.batch();
  let opsInBatch = 0;
  const flush = async (): Promise<void> => {
    if (opsInBatch === 0) return;
    await batch.commit();
    batch = db.batch();
    opsInBatch = 0;
  };

  for (const plan of plans) {
    const pubRef = db.collection('publicProfiles').doc(plan.uid);
    const pubPayload: Record<string, unknown> = {
      ...plan.publicProfileUpdate,
      updatedAt: FieldValue.serverTimestamp(),
    };
    for (const field of plan.publicProfileDeleteFields) {
      pubPayload[field] = FieldValue.delete();
    }
    batch.update(pubRef, pubPayload);
    opsInBatch += 1;

    if (Object.keys(plan.privateUserPatch).length > 0) {
      const privRef = db.collection('users').doc(plan.uid);
      batch.set(
        privRef,
        {
          ...plan.privateUserPatch,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
      opsInBatch += 1;
    }

    if (plan.privatePiiArchive) {
      // Stored in server-only migration archive (never client-readable via default deny).
      const archiveRef = db.collection('legacyProfilePiiArchive').doc(plan.uid);
      batch.set(
        archiveRef,
        {
          uid: plan.uid,
          fields: plan.privatePiiArchive,
          migratedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
      opsInBatch += 1;
    }

    if (plan.ageStatusWrite) {
      const ageRef = db.collection('ageStatus').doc(plan.uid);
      batch.set(ageRef, {
        ...plan.ageStatusWrite,
        updatedAt: FieldValue.serverTimestamp(),
      });
      opsInBatch += 1;
    }

    if (plan.datingCardWrite) {
      const cardRef = db.collection('datingCards').doc(plan.uid);
      batch.set(cardRef, {
        ...plan.datingCardWrite,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      opsInBatch += 1;
    }

    if (opsInBatch >= 380) {
      await flush();
    }
  }

  await flush();
  console.log(`APPLY complete — processed ${plans.length} profiles.`);
}

const isDirectExecution =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectExecution) {
  runCli().catch((err: unknown) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}
