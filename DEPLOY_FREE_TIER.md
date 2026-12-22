# Deploying `chatfxp.com` Strictly Within Cloudflare Free-Tier Limits

This guide lists the exact one-time interactive commands to provision and deploy the standalone API Worker (`workers/api/`) and frontend SPA with **zero billed/paid dependencies**.

---

## Free-Tier Guardrails Built Into This Repo
- **Workers:** 100k req/day, `<10 ms` CPU per invocation, 2 Cron Triggers (`*/20 * * * *` RSS, `*/30 * * * *` Markets — well below the 5-Cron limit).
- **Workers KV:** Cron-only writes (~168 writes/day total, well below 1,000 writes/day). All public reads (`GET /api/feeds`, `GET /api/markets`) hit `caches.default` (5-min edge cache) before touching KV.
- **D1 SQLite:** Indexed queries only with prepared statements (5M row reads/day, 100k row writes/day).
- **Workers AI + AI Gateway Free:** Hard D1 budget guard (`ai_usage_daily`) enforces **8,500 est. Neurons/day** globally (1,500 buffer below the 10,000 hard wall), **160 est. Neurons/user/day** across 50 editors, **15 heavy 70B calls/day** account-wide (with auto-downgrade to 8B), and **`8 req / 60s`** per-user rate limit (`USER_LIMITER`).
- **Cloudflare Zero Trust Access:** Free plan supports up to **50 admin/editor seats** protecting `/api/admin/*`.

---

## Live Production Deployment (Active)
- **Primary Portal URL:** `https://chatfxp.com` (and `https://www.chatfxp.com`)
- **API Worker URL:** `https://api.chatfxp.com` (`chatfxp-api`, Cron triggers `*/20 * * * *` and `*/30 * * * *`)
- **Portal Worker:** `chatfxp-portal` (dual-mode: `env.ASSETS` when deployed via Wrangler, or embedded `index.html` + `caches.default` edge CDN backed by immutable orphan branch `cf-edge-assets` commit `4ae57ab942055d94355b59fc339263407fab62c0`)
- **Subsite Custom Domains (19 + apex + `www` + `api` = 22 total):** `forum`, `jobs`, `partners`, `nightlife`, `proud`, `girls`, `marketplace`, `dating`, `shlish`, `babylee`, `tips`, `ask`, `news`, `meme`, `stage`, `schoolsux`, `hevre`, `mekusharim`, `sector51` under `*.chatfxp.com`
- **D1 Database:** `chatfxp_portal_db` (`b2aa0599-32c0-40d3-b121-b0b1f2c1d642`)
- **KV Namespace:** `chatfxp-feed-cache` (`ee3bfb99e95a429eb1e3678e10873a20`)
- **Zero Trust Access App (Admin Only):** `ChatFXP Admin API` (`api.chatfxp.com/api/admin`, `chatfxp.com/api/admin`), team domain `https://delicate-pond-075a.cloudflareaccess.com`, AUD `8999c987314abb09ca1e575dbb8736bc5a8fa91ab5f8dee59adc17ac458e3b7a`
- **Secrets:** `SESSION_SECRET` generated in memory and stored as an encrypted Worker `secret_text` binding (never logged or committed).

---

## Step 1 — Authenticate Wrangler (One-Time Interactive)
Run from `workers/api/`:
```bash
npx wrangler login
```

## Step 2 — Create Free-Tier D1 Database & KV Namespace
Run from `workers/api/`:
```bash
# 1. Create D1 database
npx wrangler d1 create chatfxp_db

# 2. Create KV namespace for Cron-refreshed RSS & Markets snapshots
npx wrangler kv namespace create FEED_CACHE
```
Copy the returned `database_id` and KV `id` into `workers/api/wrangler.jsonc`:
- `d1_databases[0].database_id` → `<YOUR_D1_DATABASE_ID>`
- `kv_namespaces[0].id` → `<YOUR_KV_NAMESPACE_ID>`

Also update `workers/api/wrangler.jsonc` `vars` for production:
- `"ENV": "production"` (this **strictly disables** the local `X-Dev-Admin-Email` fallback header)
- `"ALLOWED_ORIGIN": "https://chatfxp.com"`

## Step 3 — Apply D1 Migrations & Starter Seed Data
Run from `workers/api/`:
```bash
# Local dev verification
npx wrangler d1 migrations apply chatfxp_db --local

# Production remote D1
npx wrangler d1 migrations apply chatfxp_db --remote
```

## Step 4 — Set Worker Secrets (Never Committed to Git)
Run from `workers/api/`:
```bash
# Required: 32+ random characters for HMAC-SHA256 community session signing
npx wrangler secret put SESSION_SECRET

# Optional: enable Turnstile verification on public signup & post creation
npx wrangler secret put TURNSTILE_SECRET_KEY
```

## Step 5 — Configure Zero Trust Access (≤ 50 Admin / Editor Users)
1. Open **Cloudflare Zero Trust Dashboard → Access → Applications → Add an application → Self-hosted**.
2. Set the application domain to your API worker path:
   - Domain: `api.chatfxp.com` (or `<your-worker>.workers.dev`)
   - Path: `/api/admin/*`
3. Add an Allow policy listing your ≤50 editor/admin emails (or email domain / identity group).
4. Copy your **Team Domain** (`https://<your-team>.cloudflareaccess.com`) and the application's **Audience (AUD) Tag** into `workers/api/wrangler.jsonc`:
   - `"ACCESS_TEAM_DOMAIN": "https://<your-team>.cloudflareaccess.com"`
   - `"ACCESS_AUD": "<YOUR_ACCESS_AUD_TAG>"`
5. Verify AI Gateway Free has a gateway named `default` (or update `"AI_GATEWAY_ID"` in `workers/api/wrangler.jsonc`).

## Step 6 — Generate Types, Verify & Deploy the API Worker
Run from `workers/api/`:
```bash
npx wrangler types
npx tsc --noEmit
npx wrangler deploy
```
Note the deployed Worker URL (e.g., `https://chatfxp-api.<subdomain>.workers.dev` or your custom route `https://api.chatfxp.com`).

## Step 7 — Build & Deploy the Frontend SPA
From the repository root, set the public Worker URL (never put secrets in `VITE_*` variables):
```bash
# Point frontend to the deployed API Worker
export VITE_API_BASE_URL="https://api.chatfxp.com"

# Typecheck & build production SPA
npm run lint
npm run build

# Deploy portal frontend to Cloudflare Workers Static Assets
CLOUDFLARE_PLUGIN=true npm run deploy:cf
```

---

## Local Development Quick Start
1. Terminal 1 (from `workers/api/`):
   ```bash
   cp .dev.vars.example .dev.vars
   npx wrangler d1 migrations apply chatfxp_db --local
   npm run dev
   ```
2. Terminal 2 (from repository root):
   ```bash
   VITE_API_BASE_URL=http://127.0.0.1:8787 npx vite --port 5173
   ```
3. Open `http://127.0.0.1:5173` (and `http://127.0.0.1:5173/?admin_ai=1` in dev mode to open the 50-user Admin AI Task Planner & Generator directly).
