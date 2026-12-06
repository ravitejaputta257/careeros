# Dependency Risk Acceptance — 27 Nov 2026

## Decision

CareerOS is keeping `next@15.5.29` and `prisma@6.19.3` for the current release. The advisories below are **accepted, not fixed**. This record explains why the risk was accepted, what limits exposure today, and what would trigger a new decision.

The decision was made explicitly by the project owner on 27 Nov 2026 after a read-only dependency triage. No package version, lockfile entry, or source file was changed by that triage.

## Audit snapshot

| Check | Result |
|---|---:|
| `npm audit` | 0 critical, 5 high, 1 moderate, 0 low/info |
| `npm audit --omit=dev` | Same 6 advisories |
| `npm audit fix --dry-run` | 0 packages changed; all 6 advisories remain |
| `npm audit fix --dry-run` side effect | Adds 32 optional platform binaries only |

The production audit still includes Prisma because `prisma` is reachable from `@prisma/client` and the Better Auth Prisma adapters. Next.js is a runtime dependency.

Relevant installed versions:

| Package | Installed version | Note |
|---|---:|---|
| `next` | 15.5.29 | Direct dependency |
| `postcss` (root) | 8.5.33 | Patched version already present |
| `postcss` (nested under Next) | 8.4.31 | Vulnerable copy bundled by Next |
| `prisma` / `@prisma/client` | 6.19.3 | Direct dependencies |
| `@prisma/config` | 6.19.3 | Transitive via Prisma CLI |
| `deepmerge-ts` | 7.1.5 | Transitive via `@prisma/config` |
| `effect` | 3.21.0 | Transitive via `@prisma/config`, deduped with `@hookform/resolvers` |

## Advisory clusters

### 1. Next.js / nested PostCSS

npm reports one `moderate` advisory on `next` caused by its nested `postcss@8.4.31`. The underlying PostCSS advisories are:

| Advisory | Severity | Condition |
|---|---|---|
| `GHSA-qx2v-qp2m-jg93` | Moderate | XSS through unescaped `</style>` in CSS stringify output |
| `GHSA-6g55-p6wh-862q` | High | Arbitrary file read / information disclosure via attacker-controlled `sourceMappingURL` in CSS comments |
| `GHSA-fxqj-rqcc-2cmp` | Moderate | Incomplete fix for the `sourceMappingURL` disclosure |
| `GHSA-r28c-9q8g-f849` | High | Path traversal in previous source map auto-loading |

**Why this is currently unreachable in CareerOS:**

- CSS is local-only: `postcss.config.mjs` loads `tailwindcss` and `autoprefixer`; there is no user-supplied CSS source.
- The app does not accept CSS text, source maps, or CSS comments from users and does not compile CSS at runtime.
- Imported job descriptions and search snippets are treated as plain text and rendered as text, not as stylesheet input.
- The root `postcss@8.5.33` is already patched; the vulnerable copy is only the one Next pins internally.

**Supported fix:** upgrade to `next@16.4.6` (major). This was not applied.

### 2. Prisma config chain

npm reports three `high` package advisories in the Prisma CLI dependency chain:

| Advisory | Severity | Condition |
|---|---|---|
| `GHSA-ggr8-5vv4-36mx` | High | `deepmerge-ts` stack exhaustion when merging recursive object graphs |
| `GHSA-7589-6fvf-x4pw` | High | `effect` ReDoS in `Schema.TemplateLiteral` compiled regex |
| `GHSA-ggr8-5vv4-36mx` / `GHSA-7589-6fvf-x4pw` via `@prisma/config` | High | Aggregated as `prisma` and `@prisma/config` advisories by npm |

**Why this is currently unreachable in CareerOS:**

- Prisma configuration comes from the local `prisma/schema.prisma` file and environment URLs. No user-supplied object graph is passed into config merging.
- CareerOS does not import `effect`, does not use Effect Schema, and does not call template-literal validators.
- `@hookform/resolvers` is imported only through `@hookform/resolvers/zod` as `zodResolver`; the Effect resolver path is not used.
- Prisma CLI work happens at build/migration time, not on the request path.

**Supported fix:** upgrade to `prisma@7.10.1` / `@prisma/client@7.10.1` (major). This was not applied. The migration is substantial: a PostgreSQL driver adapter becomes required, the generator output path becomes mandatory, imports move from `@prisma/client` to generated files, `prisma.config.ts` is required, env loading becomes manual, and older helper patterns change. A source scan found no `Prisma.validator`, `$use`, or `$metrics` usage, which reduces but does not eliminate the work.

## Compensating controls in place

- Strict Zod validation at REST and server-action boundaries.
- All untrusted text is rendered as text; no HTML, Markdown execution, stylesheet compilation, or source-map processing of user content.
- Secrets are server-only; only `NEXT_PUBLIC_APP_URL` is public.
- AI analysis stays deterministic unless an HTTP provider is explicitly configured.
- Notification email stays disabled unless both `RESEND_API_KEY` and `NOTIFICATION_EMAIL_FROM` are set; users still opt in per category.
- No user-controlled config objects or Effect Schema inputs exist in the application.

## Review triggers

Reopen this decision if any of the following happens:

- A feature accepts user-supplied CSS, source maps, stylesheet comments, config objects, or Effect Schema inputs.
- The app starts compiling user content at runtime.
- A new critical advisory appears, or an exploit is shown to work through CareerOS's actual code paths.
- Next.js or Prisma usage changes materially, or a major upgrade is deliberately scheduled.
- A compliance or hosting requirement disallows accepted advisories.

Scheduled review: **by 25 Feb 2027**, or before production launch if later.

## Remediation options (not applied)

| Option | Effect | Status |
|---|---|---|
| Upgrade Next to 16.4.6 | Clears the Next/PostCSS cluster with vendor support | Requires dedicated maintenance release and full regression QA |
| Upgrade Prisma to 7.10.1 | Clears the Prisma config cluster with vendor support | Requires adapter, generator, config, and import migration plus full regression QA |
| Override nested PostCSS to 8.5.33 | Could clear 2 of 6 advisories | Not adopted: overrides a version Next pins exactly; unsupported and still needs full QA |

See [`docs/deployment.md`](../deployment.md) for the production runbook and environment contract.
