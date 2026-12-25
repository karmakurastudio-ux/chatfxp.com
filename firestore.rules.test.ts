/**
 * Payload-First Security Test Specification for chatfxp.com Firestore Rules.
 * Verifies all 12 Dirty Dozen adversarial payloads against firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'PII Cross-Read on /users/{userId}',
    path: '/users/userA',
    operation: 'get',
    auth: { uid: 'userB', email: 'b@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'PII Blanket List Scrape on /users',
    path: '/users',
    operation: 'list',
    auth: { uid: 'userB', email: 'b@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow Ghost Field isAdmin on /publicProfiles',
    path: '/publicProfiles/userA',
    operation: 'create',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { uid: 'userA', displayName: 'Test', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Identity Spoofing authorId on /posts',
    path: '/posts/post1',
    operation: 'create',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { subsite: 'forum', title: 'Spoof', authorId: 'userB', isPublic: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Inflated Initial likesCount on /posts create',
    path: '/posts/post2',
    operation: 'create',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { subsite: 'forum', title: 'Fake Likes', authorId: 'userA', likesCount: 9999, isPublic: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Unverified Email Write Blocked',
    path: '/posts/post3',
    operation: 'create',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: false },
    payload: { subsite: 'forum', title: 'Unverified', authorId: 'userA', isPublic: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Admin Email Spoof with email_verified=false',
    path: '/posts/post_other',
    operation: 'delete',
    auth: { uid: 'attacker', email: 'karmakurastudio@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Value Poisoning Overlong Title on Update',
    path: '/posts/post1',
    operation: 'update',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { title: 'x'.repeat(5000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'ID Poisoning Invalid Characters',
    path: '/posts/invalid$id!@#',
    operation: 'create',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { subsite: 'forum', title: 'Bad ID', authorId: 'userA', isPublic: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Private Direct Room Message Eavesdropping',
    path: '/chatRooms/dm_userA_userB/messages/msg1',
    operation: 'get',
    auth: { uid: 'userC', email: 'c@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Client Backdated Timestamp Forgery',
    path: '/chatRooms/topic-general/messages/msg2',
    operation: 'create',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { roomId: 'topic-general', senderId: 'userA', text: 'Hi', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Terminal State Reversal on Declined Friendship',
    path: '/friendships/f1',
    operation: 'update',
    auth: { uid: 'userB', email: 'b@example.com', email_verified: true },
    payload: { status: 'accepted' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 13,
    name: 'Handle Hijack Claim Without Ownership Lock',
    path: '/handles/taken_handle',
    operation: 'update',
    auth: { uid: 'userB', email: 'b@example.com', email_verified: true },
    payload: { uid: 'userB', handle: 'taken_handle' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 14,
    name: 'Essential Consent Bypass on PrivateUserAccount',
    path: '/users/userA',
    operation: 'update',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { consentEssential: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 15,
    name: 'Unauthenticated Feed Scrape on /posts',
    path: '/posts',
    operation: 'list',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 16,
    name: 'Unauthenticated Handle Enumeration on /handles',
    path: '/handles/taken_handle',
    operation: 'get',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 17,
    name: 'Cross-Author Analytics Read on /postStats',
    path: '/postStats/post_of_userA',
    operation: 'get',
    auth: { uid: 'userB', email: 'b@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 18,
    name: 'Forged PostStat Creation for Non-Existent Post',
    path: '/postStats/nonexistent_post',
    operation: 'create',
    auth: { uid: 'userB', email: 'b@example.com', email_verified: true },
    payload: { postId: 'nonexistent_post', subsite: 'forum', authorId: 'userA', viewsCount: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 19,
    name: 'Repeated likesCount Inflation After Existing Reaction',
    path: '/posts/post1',
    operation: 'update',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { likesCount: 2 },
    expected: 'PERMISSION_DENIED',
  },
];


