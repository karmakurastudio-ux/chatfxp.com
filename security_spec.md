# Security Specification — chatfxp.com Firestore Rules

## 1. Data Invariants
1. **PII Isolation**: Private user documents (`/users/{userId}`) containing `email` and personal preferences are strictly readable and writable only by `request.auth.uid == userId` (or verified admin). Collection listing on `/users` is explicitly denied.
2. **Identity Integrity**: Every write to `/posts`, `/posts/{postId}/comments`, `/posts/{postId}/reactions`, `/datingLikes`, `/chatRooms`, `/chatRooms/{roomId}/messages`, and `/friendships` must verify `request.auth.token.email_verified == true` and bind the creator/author/sender UID strictly to `request.auth.uid`.
3. **Master Gate & Atomicity**: Subcollection reads/writes on `/posts/{postId}/comments` and `/chatRooms/{roomId}/messages` verify parent document existence and access rights (`isPublic` or `participantIds`). Likes counter increments require atomic existence of the user's reaction document via `existsAfter()`.
4. **Immutable & Temporal Fields**: `createdAt` must equal `request.time` on creation and never change on update; `updatedAt` / `lastMessageAt` must equal `request.time` on updates.
5. **Terminal State Locking**: Once a `/friendships/{friendshipId}` transitions out of `pending` to `accepted` or `declined`, non-admin users cannot overwrite `status`.
6. **Path & Volumetric Guards**: Every single-document target checks `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), every string checks `.size()`, and every array checks `.size() <= MAX`.
7. **Atomic Handle Uniqueness at Scale**: Claiming or swapping a `@handle` on `/publicProfiles/{userId}` with `handleKey` enforces `existsAfter(/handles/{handleKey})` and `getAfter(...).data.uid == request.auth.uid`, preventing duplicate or hijacked handles under concurrent large-scale signups.
8. **International Data & Consent Compliance (GDPR / CCPA / COPPA / ISO-27001)**: `/users/{uid}` stores versioned consent (`consentEssential == true`, `privacyPolicyVersion`, `termsAcceptedAt`, `ageAttestation`, `locale`, `countryCode`, `lastExportedAt`) strictly owner-only; `termsAcceptedAt` cannot be forged or overwritten once recorded, and zero raw IP/GPS PII is stored on public documents.
9. **Zero Unauthenticated Scraping**: All application collections (`/posts`, `/posts/comments`, `/chatRooms`, `/chatRooms/messages`, `/chatRooms/callPeers`, `/chatRooms/members`, `/handles`, `/postStats`, `/systemPersonas`, `/globalConfig`, `/nativeSlots`, `/abExperiments`, `/contextMedia`) require Firebase Authentication (`isSignedIn()` or `isVerifiedUser()`).
10. **Owner-Scoped Analytics & One-Time Like Atomicity**: `/postStats/{postId}` is readable/listable only by the post's `authorId` (or global admin), and creation must match an existing `/posts/{postId}`'s `authorId` and `subsite`. Incrementing `posts/{postId}.likesCount` requires `!exists(.../reactions/{uid}) && existsAfter(.../reactions/{uid})` so a user can never repeatedly inflate likes.

## 2. Adversarial Payloads (All Must Fail with PERMISSION_DENIED)
1. **PII Cross-Read**: Authenticated User B performs `get` on `/users/userA`.
2. **PII Scrape**: Authenticated User B performs `list` on `/users`.
3. **Ghost Shadow Field on Profile**: User A creates `/publicProfiles/userA` with extra key `"isAdmin": true`.
4. **Identity Spoofing on Post**: User A creates `/posts/p1` with `"authorId": "userB"`.
5. **Self-Inflated Post Counters**: User A creates `/posts/p1` with `"likesCount": 9999`.
6. **Unverified Email Write**: Auth token with `email_verified: false` tries to create a post.
7. **Admin Email Spoof**: Auth token with admin email string but `email_verified: false` tries to delete User B's post.
8. **Value Poisoning on Update**: User A updates `/posts/p1` with `"title": 12345` or a 5,000-character string.
9. **ID Poisoning**: User A writes to `/posts/../../bad$id`.
10. **Direct Chat Eavesdropping**: User C reads `/chatRooms/dm_userA_userB/messages/m1` while not in `participantIds`.
11. **Backdated Timestamp Forgery**: User A creates a message with client-provided `createdAt` instead of `request.time`.
12. **Terminal State Reversal**: User B tries to change `/friendships/f1` from `status: "declined"` back to `status: "accepted"`.
13. **Handle Hijack on Signup**: User B creates `/publicProfiles/userB` referencing a `handleKey` owned by User A in `/handles`.
14. **Consent Forgery**: User A tries to set `consentEssential: false` or spoof a future `termsAcceptedAt` timestamp in `/users/userA`.
15. **Unauthenticated Feed Scrape**: Anonymous caller (`auth == null`) attempts `list` on `/posts` or `/chatRooms`.
16. **Unauthenticated Handle Enumeration**: Anonymous caller (`auth == null`) performs `get` on `/handles/some_handle`.
17. **Cross-Author Analytics Read**: User B attempts `get` or `list` on `/postStats` documents authored by User A.
18. **Forged PostStat Creation**: User B creates `/postStats/nonexistent_post` with spoofed `authorId: "userA"`.
19. **Repeated Likes Counter Inflation**: User A updates `posts/p1.likesCount += 1` when `/posts/p1/reactions/userA` already exists.


