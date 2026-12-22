# Security Summary

chatfxp.com enforces authentication, role boundaries, and user data isolation independently on both the backend Express server and the deployed Firestore security rules—never trusting client-side role state or UI preview toggles.

## Verified Safeguards

- **Cryptographic Google Sign-In Verification & 5-Tier Server RBAC**: All administrative, moderation, and private user API endpoints verify Firebase Auth RS256 ID tokens cryptographically against Google's public x509 signing certificates. Forged tokens and spoofed role headers (`X-User-Role`, `X-Founder-Email`) are rejected with HTTP 401.
- **Strict Five-Tier Access Isolation (`founder`, `admin`, `sub_admin`, `system_user`, `user`)**:
  - Guests, Users, and Sub-Community Admins are blocked from global triage logs, user directories, and Founder settings.
  - Regular Admins are blocked from Founder-only affiliate `/go/` partner settings, role assignments, and the Founder security audit endpoint.
  - Sub-Community Admins can moderate (pin/delete) only inside forums and public chat rooms matching their server-assigned `assignedSubsites` list; unassigned forums and private rooms are blocked at both the API and database rule layers.
  - Direct self-upgrade requests (`User` / `Sub-Admin` / `Admin` attempting to promote themselves to `Founder` or `Admin`) are blocked by both the Express API and Firestore rules (`userRoles` is Founder-write-only; `admins` is locked against all client writes).
- **Owner-Only "הנתונים שלי" (My Data & Privacy) Isolation**: Private user records (`/users/{uid}` and `/api/my-data/:targetUid`) are strictly restricted to the authenticated account owner. Cross-user read, export, edit, and delete attempts are rejected across every role, including Admin and Founder, and listing `/users` is disabled.
- **Hidden Route & Environment Protection**: Direct probes to `/.env`, `/.env.local`, `/.git/HEAD`, `/api/env`, `/api/debug`, `/api/secrets`, and `/api/config/internal` return HTTP 403 without exposing environment variables or secret names. Infrastructure status and template routes require Admin/Founder verification, and private paths (`/admin`, `/governance`, `/my-data`, `/settings`) emit `X-Robots-Tag: noindex, nofollow, noarchive` and are disallowed in `/robots.txt`.
- **On-Demand Live Audit**: The Founder Control Panel includes a one-click **"בדיקת אבטחה והרשאות"** button backed by a Founder-only endpoint (`POST /api/admin/audit-security`) that re-runs live server and database rule checks on demand and displays green/red status badges.

## PoC Verification

Executed `npx tsx tests/security.audit.test.ts` against a live local instance of the Express backend (`createApp`) and the deployed `firestore.rules` file, simulating Guest, User, Sub-Community Admin (assigned strictly to `jobs`), Admin, and Founder actors across all five security categories plus Hebrew RTL SEO and `/go/` partner redirection:

- **Total Checks Run**: 53
- **Passed**: 53
- **Failed**: 0
- **Key Verified Outcomes**:
  - Guest/User/Sub-Admin access to `/api/admin/triage-logs`, `/api/admin/users-directory`, and `/api/admin/affiliate-settings`: blocked (HTTP 401/403).
  - Spoofed `X-User-Role: founder` header with forged Bearer token: rejected (HTTP 401).
  - Cross-user `/api/my-data/victim-other-uid` tested as User, Sub-Admin, Admin, and Founder: blocked (HTTP 403); own UID access: allowed (HTTP 200).
  - Sub-Admin (`jobs`) moderation attempt on unassigned `sector51` and `forum`: blocked (HTTP 403); moderation on assigned `jobs`: allowed (HTTP 200).
  - Direct role self-upgrade (`POST /api/admin/roles/self-upgrade`) tested as Guest, User, Sub-Admin, and Admin: blocked (HTTP 401/403).
  - Hidden paths (`/.env`, `/.env.local`, `/.git/HEAD`, `/api/env`, `/api/debug`, `/api/secrets`, `/api/config/internal`): blocked (HTTP 403) with zero secret names leaked.
  - Public Hebrew RTL SSR (`GET /?subsite=forum`), `/robots.txt`, `/sitemap.xml` split index, and `/go/ksp-hardware` 302 redirect: all verified passing.
