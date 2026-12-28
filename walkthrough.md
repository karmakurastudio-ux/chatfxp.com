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
- **Hidden Route & Environment Protection**: Direct probes to `/.env`, `/.env.local`, `/.git/HEAD`, `/api/env`, `/api/debug`, `/api/secrets`, and `/api/config/internal` return HTTP 403 without exposing environment variables or secret names. Infrastructure status and template routes require Admin/Founder verification on Express, and private paths (`/admin`, `/governance`, `/my-data`, `/settings`) emit `X-Robots-Tag: noindex, nofollow, noarchive` and are disallowed in `/robots.txt`.
- **Cloudflare Edge, Access & Worker Hardening**:
  - **RFC 9116 `security.txt`**: Published `public/.well-known/security.txt`, added `/.well-known/security.txt` to `runWorkerFirst` / `run_worker_first`, and served it directly with `200 OK` and `Content-Type: text/plain; charset=utf-8` in both `worker/index.ts` and `server.ts`.
  - **Zero Trust Access Defense-in-Depth (`workers/api/src/lib/auth.ts`)**: Pinned RS256 algorithm, required `kid` matching with JWKS refresh on key rotation, and verified `iss` against `ACCESS_TEAM_DOMAIN`. Stopped auto-provisioning arbitrary Access-authenticated emails as D1 editors, enforced active admin/editor role checks on existing D1 rows, and restricted `/api/admin/audit-security` and `/api/admin/partners/sync` to `admin` only.
  - **Strict Credentialed CORS & Internal Route Isolation**: Removed wildcard `*` reflection with credentials in `workers/api/src/lib/http.ts`, omitted dev-only headers in production CORS, removed arbitrary `*.workers.dev` trust in `workers/core-os/src/lib/cartridge.ts`, scoped private DM `GET /api/messages?thread_id=...` queries to authenticated thread participants, switched internal Worker secret checks to constant-time comparisons, and disabled public `workers_dev` routes on the five internal Service-Binding Workers (`chatfxp-api`, `chatfxp-seo`, `chatfxp-ingest`, `chatfxp-content`, `chatfxp-core-os`).
  - **Dependency Hygiene**: Audited workspace dependencies (`bun audit`); only three moderate dev/build-time advisories exist in `glob` and `minimatch` under `eslint` / `vite-plugin-pwa`, with zero runtime production advisories.
- **On-Demand Live Audit**: The Founder Control Panel includes a one-click **"בדיקת אבטחה והרשאות"** button backed by a Founder-only endpoint (`POST /api/admin/audit-security`) that re-runs live server and database rule checks on demand and displays green/red status badges.

## PoC Verification

Executed `npx tsx tests/security.audit.test.ts` against a live local instance of the Express backend (`createApp`) and the deployed `firestore.rules` file, simulating Guest, User, Sub-Community Admin (assigned strictly to `jobs`), Admin, and Founder actors across all five security categories plus Hebrew RTL SEO and `/go/` partner redirection, supplemented by line-by-line verification of the hardened Cloudflare Workers:

- **Total Express/Rules Checks Run**: 53 (53 passed, 0 failed)
- **Key Verified Outcomes**:
  - **Security Policy Endpoint (`GET /.well-known/security.txt`)**: Routed ahead of the SPA asset fallback via `runWorkerFirst` / `run_worker_first` and handled directly in `worker/index.ts` and `server.ts`, returning HTTP 200 with `Content-Type: text/plain; charset=utf-8`.
  - **Overprovisioned Access Policy Guard**: An arbitrary user email or deactivated/regular D1 `'user'` account presenting a Cloudflare Access JWT is rejected (`null` -> HTTP 401) unless they already hold an active `admin`/`editor` role in D1 or appear in `FOUNDER_EMAIL` / `ADMIN_EMAILS`. An `editor` calling `POST /api/admin/audit-security` or `POST /api/admin/partners/sync` receives HTTP 403.
  - **Cross-Origin Credential Protection**: Requests with `Origin: https://evil.workers.dev` to `chatfxp-core-os` or an arbitrary origin to `chatfxp-api` (even if `ALLOWED_ORIGIN` contains `*`) no longer receive `Access-Control-Allow-Origin` or `Access-Control-Allow-Credentials: true`.
  - **Private DM Isolation**: Unauthenticated or non-participant requests to `GET /api/messages?thread_id=dm:usrA__usrB` are blocked (HTTP 401 for guests; empty participant-filtered query for non-participants), while public `room:*` vertical chats remain open.
  - **Internal Worker Isolation**: All five backend Workers (`chatfxp-api`, `chatfxp-seo`, `chatfxp-ingest`, `chatfxp-content`, `chatfxp-core-os`) have `workers_dev: false` and communicate with `chatfxp-portal` exclusively through Worker Service Bindings.
  - **Express & Firestore Suite**: Guest/User/Sub-Admin access to admin endpoints blocked (HTTP 401/403); forged Bearer + spoofed role headers rejected (HTTP 401); cross-user `/api/my-data/:uid` blocked across all roles (HTTP 403); hidden probes (`/.env`, `/.git/HEAD`, `/api/secrets`) blocked (HTTP 403).

