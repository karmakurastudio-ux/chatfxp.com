import assert from 'node:assert/strict';
import { planProfileMigration } from '../scripts/migrate-public-profiles.ts';

function runTests(): void {
  let passed = 0;

  // 1. Legacy adult profile with sensitive fields + explicit datingAge 28 + datingActive true
  {
    const plan = planProfileMigration({
      uid: 'adult_legacy_1',
      publicProfile: {
        uid: 'adult_legacy_1',
        displayName: 'דנה לוי',
        handle: 'dana_tlv',
        avatarUrl: 'https://example.com/dana.jpg',
        bio: 'אוהבת מוזיקה וקפה',
        city: 'תל אביב',
        topics: ['מוזיקה'],
        gender: 'female',
        ageGroup: '25+',
        datingActive: true,
        datingAge: 28,
        datingLookingFor: 'קשר רציני',
        isDiscoverable: true,
      },
      privateUser: {
        uid: 'adult_legacy_1',
        ageAttestation: '18_plus',
      },
      existingAgeStatus: null,
    });

    assert.equal(plan.resolvedAgeStatus, '18_plus');
    assert.deepEqual(plan.publicProfileUpdate, { isAdult: true });
    assert.deepEqual(plan.publicProfileDeleteFields.sort(), [
      'ageGroup',
      'datingActive',
      'datingAge',
      'datingLookingFor',
      'gender',
    ]);
    assert.equal(plan.privateUserPatch.gender, 'female');
    assert.equal(plan.privateUserPatch.ageGroup, '25+');
    assert.equal(plan.privateUserPatch.datingActive, true);
    assert.equal(plan.privateUserPatch.datingAge, 28);
    assert.equal(plan.privateUserPatch.datingLookingFor, 'קשר רציני');
    assert.deepEqual(plan.ageStatusWrite, {
      uid: 'adult_legacy_1',
      status: '18_plus',
      source: 'migration_from_attestation',
    });
    assert.equal(plan.datingCardWrite?.datingAge, 28);
    assert.equal(plan.datingCardWrite?.isActive, true);
    assert.equal(plan.privatePiiArchive, null);
    passed += 1;
    console.log('PASS: legacy adult moves sensitive fields, sets isAdult=true, creates datingCard');
  }

  // 2. Legacy profile with unknown/missing attestation -> NEVER assumed adult
  {
    const plan = planProfileMigration({
      uid: 'unknown_user_1',
      publicProfile: {
        uid: 'unknown_user_1',
        displayName: 'משתמש ותיק',
        city: 'חיפה',
        gender: 'male',
        datingActive: true,
        datingAge: 30,
        isDiscoverable: true,
      },
      privateUser: {
        uid: 'unknown_user_1',
      },
      existingAgeStatus: null,
    });

    assert.equal(plan.resolvedAgeStatus, 'unknown');
    assert.deepEqual(plan.publicProfileUpdate, { isAdult: false, isDiscoverable: false });
    assert.equal(plan.ageStatusWrite?.status, 'unknown');
    assert.equal(plan.ageStatusWrite?.source, 'migration_unknown');
    assert.equal(plan.privateUserPatch.datingActive, false);
    assert.equal(plan.privateUserPatch.datingAge, undefined);
    assert.equal(plan.datingCardWrite, null);
    assert.ok(plan.publicProfileDeleteFields.includes('gender'));
    assert.ok(plan.publicProfileDeleteFields.includes('datingAge'));
    passed += 1;
    console.log('PASS: unknown/missing attestation fails closed (isAdult=false, isDiscoverable=false, no datingCard)');
  }

  // 3. Legacy minor with datingActive=true and datingAge=17 -> stripped and blocked
  {
    const plan = planProfileMigration({
      uid: 'minor_user_1',
      publicProfile: {
        uid: 'minor_user_1',
        displayName: 'נועם',
        city: 'ירושלים',
        ageGroup: '14-18',
        datingActive: true,
        datingAge: 17,
        isDiscoverable: true,
      },
      privateUser: {
        uid: 'minor_user_1',
        ageAttestation: '13_17',
        datingActive: true,
      },
      existingAgeStatus: null,
    });

    assert.equal(plan.resolvedAgeStatus, '13_17');
    assert.deepEqual(plan.publicProfileUpdate, { isAdult: false, isDiscoverable: false });
    assert.equal(plan.privateUserPatch.datingActive, false);
    assert.equal(plan.privateUserPatch.datingAge, undefined);
    assert.equal(plan.datingCardWrite, null);
    assert.equal(plan.ageStatusWrite?.status, '13_17');
    passed += 1;
    console.log('PASS: legacy minor forced non-discoverable with datingActive=false and no datingCard');
  }

  // 4. Adult with datingActive=true and MISSING/invalid datingAge -> NEVER invents age
  {
    const plan = planProfileMigration({
      uid: 'adult_no_age_1',
      publicProfile: {
        uid: 'adult_no_age_1',
        displayName: 'איתי כהן',
        city: 'באר שבע',
        datingActive: true,
      },
      privateUser: {
        uid: 'adult_no_age_1',
        ageAttestation: '18_plus',
      },
      existingAgeStatus: {
        uid: 'adult_no_age_1',
        status: '18_plus',
      },
    });

    assert.equal(plan.resolvedAgeStatus, '18_plus');
    assert.equal(plan.ageStatusWrite, null); // existing valid server ageStatus preserved
    assert.equal(plan.privateUserPatch.datingActive, false);
    assert.equal(plan.privateUserPatch.datingAge, undefined);
    assert.equal(plan.datingCardWrite, null);
    assert.ok(plan.warnings.some((w) => w.includes('instead of inventing an age')));
    passed += 1;
    console.log('PASS: adult without valid datingAge skips datingCard instead of inventing age');
  }

  // 5. Accidental onboarding PII fields stripped from publicProfiles and isolated in privatePiiArchive
  {
    const plan = planProfileMigration({
      uid: 'pii_user_1',
      publicProfile: {
        uid: 'pii_user_1',
        displayName: 'תמר',
        fullName: 'תמר ישראלי',
        dob: '2001-05-14',
        username: 'tamar01',
        altNickname: 'תמי',
        useAltNicknameDefault: true,
      },
      privateUser: {
        uid: 'pii_user_1',
        ageAttestation: '18_plus',
      },
      existingAgeStatus: {
        uid: 'pii_user_1',
        status: '18_plus',
      },
    });

    assert.deepEqual(plan.publicProfileDeleteFields.sort(), [
      'altNickname',
      'dob',
      'fullName',
      'useAltNicknameDefault',
      'username',
    ]);
    assert.deepEqual(plan.privatePiiArchive, {
      fullName: 'תמר ישראלי',
      dob: '2001-05-14',
      username: 'tamar01',
      altNickname: 'תמי',
      useAltNicknameDefault: true,
    });
    assert.equal(plan.privateUserPatch.fullName, undefined);
    assert.equal(plan.privateUserPatch.dob, undefined);
    passed += 1;
    console.log('PASS: accidental onboarding PII stripped from publicProfiles and archived safely');
  }

  // 6. Existing server ageStatus=13_17 wins over conflicting private ageAttestation=18_plus
  {
    const plan = planProfileMigration({
      uid: 'conflict_minor_1',
      publicProfile: {
        uid: 'conflict_minor_1',
        displayName: 'שיר',
        datingActive: true,
        datingAge: 22,
        isDiscoverable: true,
      },
      privateUser: {
        uid: 'conflict_minor_1',
        ageAttestation: '18_plus',
      },
      existingAgeStatus: {
        uid: 'conflict_minor_1',
        status: '13_17',
      },
    });

    assert.equal(plan.resolvedAgeStatus, '13_17');
    assert.deepEqual(plan.publicProfileUpdate, { isAdult: false, isDiscoverable: false });
    assert.equal(plan.ageStatusWrite, null);
    assert.equal(plan.datingCardWrite, null);
    assert.equal(plan.privateUserPatch.datingActive, false);
    passed += 1;
    console.log('PASS: server ageStatus=13_17 overrides conflicting client attestation=18_plus');
  }

  console.log(`\nALL ${passed}/${passed} migration planner tests PASSED.`);
}

runTests();
