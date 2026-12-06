# CareerOS Deployment Runbook

**Status:** no deployment has been performed.

A target has now been chosen for the simple free setup: **Vercel for the app and Neon for PostgreSQL**, using a free `vercel.app` address. Follow [`docs/deployment-vercel-neon.md`](deployment-vercel-neon.md) for the click-by-click browser guide. This file remains the fuller technical reference.

This runbook covers the production-safe sequence, environment contract, health gates, backup/restore, and rollback.

## 1. Information still required

| Input | Needed for |
|---|---|
| Hosting provider / deployment model | Build command, start command, one-off migration command, runtime region |
| Public HTTPS origin | `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` |
| PostgreSQL provider and host | `DATABASE_URL`, `DIRECT_URL`, TLS settings, pool behavior |
| Secret store | Injecting server-only values without committing `.env` |
| Node version | Must be pinned; local QA used Node 22.16.0 |
| Backup destination | Encrypted, access-controlled pre-deploy backup storage |
| Admin operator | Person approved to run migrations and verify health gates |

## 2. Environment contract

`.env.example` is the canonical list. Validate every production value against [`src/lib/env.ts`](../src/lib/env.ts).

### Required server-only values

| Variable | Rule |
|---|---|
| `DATABASE_URL` | Valid PostgreSQL URL used by the app. Use `?schema=public` with Prisma. It may be a pooled URL if the provider supports Prisma correctly. |
| `DIRECT_URL` | Valid PostgreSQL URL used by Prisma CLI for migrations. Prefer a direct, non-pooled connection. Also required by env validation. |
| `BETTER_AUTH_SECRET` | At least 32 characters. Generate with `npx auth@latest secret`. Rotate only during a maintenance window because rotation invalidates sessions and short-lived support-view cookies. |
| `BETTER_AUTH_URL` | Exact public origin, including `https://`. Must match the deployed origin. |

### Required public value

| Variable | Rule |
|---|---|
| `NEXT_PUBLIC_APP_URL` | Exact public origin, including `https://`. Baked into the client bundle at **build time**, so build and runtime must use the same value. This variable is intentionally public. |

### Optional values

| Variable | Rule |
|---|---|
| `NODE_ENV` | Set to `production` by the host. The schema defaults to `development` when absent. |
| `AI_PROVIDER_MODE` | `deterministic` by default. Use `http` only with an explicitly configured provider. |
| `AI_PROVIDER_BASE_URL`, `AI_PROVIDER_API_KEY`, `AI_PROVIDER_MODEL`, `AI_PROVIDER_TIMEOUT_MS` | Required only when `AI_PROVIDER_MODE="http"`. API key is server-only. Any provider/transport/schema failure falls back to deterministic output. |
| `RESEND_API_KEY`, `NOTIFICATION_EMAIL_FROM` | Both must be set to enable email notifications. If either is absent, no external email request is made. Users still opt in per category. |

Never expose `DATABASE_URL`, `DIRECT_URL`, `BETTER_AUTH_SECRET`, `AI_PROVIDER_API_KEY`, or `RESEND_API_KEY` to the browser.

## 3. Pre-deployment release evidence

The following gates passed before this runbook was written:

- `npm run typecheck`
- `npx prisma validate`
- Clean production build after deleting `.next`
- REST regression: 72 passed, 0 failed
- Browser sweep: 26 user routes rendered; `/admin` correctly redirected a `USER`
- Console errors: 0
- Responsive checks: 14 routes at 375px and 768px, no horizontal overflow
- Lighthouse: 100/100/100 for Accessibility, Best Practices, SEO on representative pages; no performance score was claimed
- Database baseline restored exactly; temporary QA files removed; local server stopped

Accepted dependency risk is recorded in [`docs/security/dependency-risk-acceptance.md`](security/dependency-risk-acceptance.md).

## 4. Production sequence

Run commands in this order from a trusted deployment host with network access to PostgreSQL.

```bash
# 1. Install locked dependencies.
npm ci

# 2. Confirm the schema is valid before touching the database.
npm run prisma:validate

# 3. Create an encrypted pre-deploy database backup.
#    Use a plain PostgreSQL URL without Prisma's ?schema=public suffix.
pg_dump --format=custom --no-owner --no-privileges \
  "$PG_URL_FOR_PSQL" -f careeros-predeploy-backup.dump

# 4. Apply Prisma migrations.
npm run prisma:deploy

# 5. Apply companion SQL constraints and idempotent seed data.
psql "$PG_URL_FOR_PSQL" -f prisma/additional-constraints.sql

# 6. Build with the exact production environment values.
#    NEXT_PUBLIC_APP_URL is baked into client bundles at this step.
npm run build

# 7. Start the app. Respect the host's PORT variable if required.
npm run start
```

`prisma/additional-constraints.sql` contains raw CHECK/partial-unique constraints and fixed-UUID seed rows that Prisma cannot express. It is idempotent: reapplying refreshes built-in resume templates, curated interview question sets, and the DSA topic catalogue without duplicating rows. Do not skip it.

If the hosting provider cannot run one-off commands, run steps 2–5 from a trusted admin host on the private database network. Do not add migration or SQL execution to application startup.

## 5. Health gates

| Endpoint | Expected response | Meaning |
|---|---|---|
| `GET /api/health` | `200` with `status: "ok"` | Process is running |
| `GET /api/ready` | `200` with `status: "ok"` | Required env vars parse and PostgreSQL answers `SELECT 1` |
| `GET /api/ready` | `503` | Environment or database check failed; do not route traffic |

Example smoke checks, replacing the origin:

```bash
curl -fsS https://YOUR_ORIGIN/api/health
curl -fsS https://YOUR_ORIGIN/api/ready
curl -sS -o /dev/null -w '%{http_code}\n' https://YOUR_ORIGIN/
curl -sS -o /dev/null -w '%{http_code}\n' https://YOUR_ORIGIN/sign-in
curl -sS -o /dev/null -w '%{http_code}\n' https://YOUR_ORIGIN/api/applications
```

Expected: health and ready return `200`; `/` and `/sign-in` return `200`; unauthenticated `/api/applications` returns `401`. An unauthenticated visit to `/dashboard` should redirect to `/sign-in`.

## 6. Backup and restore

Pre-deploy backup:

```bash
pg_dump --format=custom --no-owner --no-privileges \
  "$PG_URL_FOR_PSQL" -f careeros-predeploy-backup.dump
```

Restore from backup — **destructive; use only in a maintenance window after stopping application writes**:

```bash
pg_restore --clean --if-exists --no-owner --no-privileges \
  --dbname "$PG_URL_FOR_PSQL" careeros-predeploy-backup.dump
```

After restore, verify application row counts and rerun `/api/ready`. Store backups encrypted with restricted access; they contain personal application and profile data. Never commit backups or `.env` files.

## 7. Rollback

1. Redeploy the previous application artifact first. Application rollback does not require a database restore when the schema is unchanged.
2. Do not assume Prisma migrations are automatically reversible. If a schema migration caused the failure, stop writes, restore the pre-deploy backup, and reapply `additional-constraints.sql` only if the backup predates it and the SQL was not included in the backup.
3. If `BETTER_AUTH_SECRET` was rotated, expect all users to sign in again; coordinate this before the deploy.
4. Re-run both health gates and the REST smoke checks after rollback.

## 8. Deployment boundaries

This deployment prep does not add features, enable external provider calls, send emails, submit anything to employers, or change the accepted dependency-risk decision. AI analysis remains deterministic and email remains suppressed unless their optional environment values are explicitly set.
