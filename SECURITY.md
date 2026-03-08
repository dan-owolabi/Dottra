# Security Template

This repository handles production user data and privileged database access. Treat security requirements as **non-optional**.

---

## Agent Rules (MUST FOLLOW)

- **No secrets in code — ever**
  - Never commit: Service role keys, JWT secrets, database passwords, API keys.
  - Client-side env vars must be limited to `NEXT_PUBLIC_*` and must be non-sensitive.
  - **Never paste API keys into AI chats, Slack, Notion, or any external tool. Use `process.env` exclusively.**
  - Use `.env.local` for local secrets. Ensure `.env*.local` is in `.gitignore` before writing any value to it.

- **`.gitignore` is your first file, not your last**
  - Create `.gitignore` before writing any code or env files.
  - Must include at minimum: `.env`, `.env.local`, `.env*.local`, `*.pem`, `*.key`, `node_modules/`, `.DS_Store`
  - Verify with `git status` before every first commit. A secret committed once is compromised permanently — even after deletion from history.

- **Assume public keys are public**
  - Anyone can extract client-side keys from a web app.
  - All data protection must be enforced via **RLS**, safe RPCs, and server-side checks.

- **Service role usage**
  - Service role keys may only be used in:
    - Next.js Route Handlers (`src/app/api/**`)
    - Edge Functions or serverless functions
    - Trusted backend workers
  - Never expose service role keys to the browser.

- **RLS is mandatory**
  - Any public or semi-public table must have RLS enabled.
  - Avoid permissive write policies like `WITH CHECK (true)` for `INSERT/UPDATE/DELETE`.

- **Prefer server endpoints for public write actions**
  - Any endpoint that records analytics/clicks must:
    - Validate input (e.g. `zod`)
    - Apply rate limits
    - Use service-role DB writes on the server
  - Client components must not call write RPCs directly. Use a server route.

- **Function hardening**
  - All security definer functions must have a fixed `search_path`:
    ```sql
    SET search_path = public, extensions
    ```
  - Restrict function execution grants:
    - Only grant `EXECUTE` to roles that need it (often `service_role` only).

- **Do not increase attack surface**
  - Do not attach privileged objects to `window` unless strictly required.
  - Avoid broad CORS (`*`) except where explicitly intended and reviewed.

---

## Required Checks Before Merge

- **Repository scan**
  - Search for leaked keys:
    - Service role keys
    - JWTs (`eyJ...`)
    - Any secret keys or tokens

- **Database advisors** (required after any DB/RLS/function change)
  - Run:
    - Security advisor
    - Performance advisor

- **Verify public write paths**
  - Confirm no public tables allow anonymous inserts without validation/rate limiting.
  - Confirm any public write action is routed through a server endpoint.

---

## Patterns To Use

- **Server-side click tracking**
  - Use a Next API route with rate limiting and service-role DB writes.
  - Example endpoints:
    - `/api/ad-click` → calls `record_ad_click(...)` via service role
    - `/api/affiliate-click` → calls `record_affiliate_movie_click(...)` via service role

- **Restrict click-tracking RPC execution**
  - Click tracking functions must be `service_role`-only.
  - Never grant these functions to `anon` or `authenticated`.

- **Public analytics**
  - Prefer a server endpoint that accepts sanitized payloads and enforces bot checks.

- **Admin-only RPC actions**
  - Admin endpoints must use service role client and proper authorization.
  - Avoid using the anon client inside admin routes.

---

## Enforced Architecture

### Option A (Enforced): Server routes for any privileged writes

- Direct writes to protected tables from client code are not allowed.
- All privileged writes must go through Next.js Route Handlers under `src/app/api/**`.
- Server routes must:
  - Validate input (e.g. `zod`)
  - Rate limit
  - Authenticate via `Authorization: Bearer <JWT>` (enterprise/stateless)
  - Use service role for DB writes

### Option B (Enforced): Anonymous activity is local-only

- Anonymous activity must remain local until login.
- Cloud state for user data is **authenticated-only**:
  - User watchlists
  - Recently viewed items
  - Watch progress
  - Any user-specific data

---

## Key Implementation Points

- **Authorization header helpers**
  - Use `authFetch` for user-authenticated endpoints.
  - Use `apiFetch` for management portal calls.

- **Admin endpoints**
  - All `/api/admin/**` endpoints must use proper authorization and service role client.

- **Management interfaces**
  - Management UI must use server endpoints for all privileged operations.

---

## Database Hardening Rules (Enforced)

- **Protected tables** (examples):
  - Admin tables
  - Push tokens
  - User data tables
  - Any sensitive business data

- **RLS and grants**
  - Admin tables are service-role only (no `anon`/`authenticated` table privileges).
  - Public tables allow read-only access where appropriate.
  - Table writes are service-role only (via server endpoints).

- **Function grants + hardening**
  - Sensitive RPCs are `service_role` execute only:
    - User registration functions
    - Click tracking functions
    - Admin functions
    - User data retrieval functions
  - SECURITY DEFINER functions must have fixed `search_path`.

---

## Infrastructure Security

- **DDoS Protection**
  - All production traffic must sit behind Cloudflare or Vercel Edge Config.
  - Enable rate limiting at the edge — not just at the application layer.
  - Configure challenge pages for suspicious traffic patterns (bot score, geo-blocking if needed).
  - Never expose origin server IP directly. Cloudflare proxied (`orange cloud`) must be on for all DNS records.
  - Set Vercel edge middleware to block abusive patterns before they reach your functions.

- **Environment Separation**
  - Test and production environments must be **completely separate**: separate databases, separate API keys, separate Supabase projects, separate deployment targets.
  - Never run tests against the production database. Ever.
  - Production credentials must not exist in any developer's local `.env` unless they are explicitly authorized.
  - Use separate Supabase branches or projects for `local → staging → production` pipeline.
  - CI/CD pipelines must use isolated environment secrets scoped per environment.

- **Backups and Restoration**
  - Automate database backups on a scheduled cadence (daily minimum for production).
  - **An untested backup is not a backup.** Restoration must be tested on a schedule — at minimum monthly.
  - Document the restoration procedure and store it outside the system being backed up.
  - Test restoration to a staging environment, not production.
  - Alert on backup failures immediately. Silence is not success.

---

## Security Engineer Review Checklist

Run this review before every production deploy and after any infrastructure change.

**Secrets and Environment**
- [ ] No API keys, tokens, or secrets anywhere in source code or commit history
- [ ] `.gitignore` created before first commit and covers all env files
- [ ] All secrets accessed via `process.env` only
- [ ] CI/CD environment variables scoped correctly per environment

**Network and Edge**
- [ ] Cloudflare or Vercel edge protection active on all production domains
- [ ] Origin IP not exposed — all DNS records proxied
- [ ] Rate limiting configured at the edge for all public-facing routes
- [ ] CORS policy is explicit — no wildcard `*` on sensitive routes

**Database and RLS**
- [ ] RLS enabled on every public or semi-public table
- [ ] No permissive `WITH CHECK (true)` policies on write operations
- [ ] Admin tables restricted to `service_role` only
- [ ] All SECURITY DEFINER functions have fixed `search_path`
- [ ] Supabase Security Advisor run and findings resolved

**Application Layer**
- [ ] All public write endpoints validate input (zod or equivalent)
- [ ] Rate limiting applied at the server route level, not just edge
- [ ] No write RPCs called directly from client components
- [ ] Service role key never referenced in any client-side file

**Environments and Backups**
- [ ] Production and test/staging are fully separated
- [ ] Backup automation confirmed running
- [ ] Restoration tested against staging within the last 30 days
- [ ] Backup failure alerting is active

---

## Incident Response (If a key is exposed)

- Rotate impacted keys immediately.
- Audit RLS policies and function grants.
- Review logs for unusual access patterns.
- Add a regression test/checklist entry to prevent recurrence.
