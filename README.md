# CareerOS

CareerOS is a production-focused career operating system for tracking applications, tailoring resumes, preparing for interviews, practicing DSA, following roadmaps, keeping private notes, and measuring job-search progress.

## Current stage

Completed features:

### Feature 1 — Foundation

- Next.js App Router
- Strict TypeScript
- Tailwind CSS theme
- Reusable UI primitives
- React Query provider
- Theme provider with dark mode
- Toast provider
- Prisma client singleton
- Environment validation
- Standard API response helpers
- Health and readiness endpoints
- Global loading, error, and not-found states
- Public landing page

### Feature 2 — Authentication

- Better Auth with PostgreSQL/Prisma adapter
- Database-backed sessions
- Sign-up and sign-in with email/password
- Sign-out
- Server-side protected layout and dashboard guard
- Reusable auth form components with React Hook Form and Zod
- Auth API catch-all handler at `/api/auth/*`

Email verification, password reset, MFA, OAuth, and tenant/workspace creation are not part of this feature.

### Feature 3 — Dashboard

- Server-rendered workspace overview with live database data
- KPI cards for applications, active pipeline, upcoming interviews, DSA progress, and explicit roadmap task completion
- Recent applications table, pipeline breakdown, next-actions list, and 14-day activity trend
- User and active-tenant scoped queries with no placeholder records
- Route-level loading skeleton and error boundary
- `GET /api/dashboard/summary` BFF endpoint with standard response envelope

Onboarding and module CRUD screens are not part of this feature.

### Feature 4 — Application shell and sidebar

- Responsive protected shell with a fixed desktop sidebar and mobile drawer
- Desktop collapse/expand state persisted in local storage
- Active-route highlighting with accessible `aria-current` state
- Keyboard-safe mobile drawer with focus management, focus trap, Escape close, and body scroll lock
- Shared workspace lookup used by the shell and dashboard
- Navigation contains only implemented routes; no dead links or coming-soon items

Module screens and routes are not part of this feature.

### Feature 5 — Job Application Tracker

- Server-rendered application list with search, stage filter, archive view, sorting, and pagination
- Create and edit forms using React Hook Form and Zod
- Application detail with stage control, notes, activity timeline, and soft delete
- Lazy creation of a personal workspace on the first application save
- Application service shared by pages, server actions, and REST endpoints
- User and active-tenant scoped queries on every read and write
- Loading skeletons, error boundaries, and accessible empty states
- REST contract in `docs/api/applications.md`

Other modules remain out of scope for this feature.

### Feature 6 — Profile and target roles

- Server-rendered profile overview with explicit, non-judgmental completeness weighting
- User-scoped profile basics, education, experience, projects, skills, certifications, and links
- React Hook Form and Zod editors for every profile section
- Target role list with search, status filter, sorting, pagination, create, edit, activate/pause, and delete
- Shared profile and target-role services used by pages, server actions, and REST endpoints
- User-scoped writes with no tenant dependency; skills are globally de-duplicated by exact name
- Reusable form field, section card, delete button, and error-page primitives
- Loading skeletons, error boundaries, accessible tables/forms, and nav links for implemented routes
- REST contract in `docs/api/profile.md`

AI analysis, cover letters, interviews, DSA, roadmaps, and billing remain out of scope.

### Feature 7 — Resume Builder (P0)

- Two seeded, idempotent ATS-conscious templates: `standard` and `compact`
- Server-rendered resume list with search, sorting, and pagination
- Structured, Zod-validated sections with add, edit, reorder, hide, and remove controls
- Draft, active, submitted, and archived versions with duplicate, rename, status changes, and snapshot refresh
- Locked submitted versions that require duplication before further edits
- Profile sync that refreshes untouched profile-sourced sections and preserves manual overrides
- Deterministic, transient content-quality checks; no AI or model-training claims
- Shared normalized document model for print-safe preview and server-generated PDF export
- Resume service shared by pages, server actions, and REST endpoints
- User and accessible-workspace scoping on every resume read and write
- Loading skeleton, error boundary, accessible forms/tables, and a Resume nav link
- REST contract in `docs/api/resumes.md`

AI tailoring, cover letters, DOCX export, document import, and application-artifact attachment remain out of scope.

### Feature 8 — AI Resume Analyzer (P0)

- Evidence-first resume review against a saved target role and/or pasted job description
- Structured findings, suggestions, source citations, scores, and explicit uncertainties
- Deterministic local analyzer by default; optional server-only HTTP-compatible provider with timeout and fallback
- Suggestion accept/edit/ignore/reset states stored in the analysis; no resume edit without an explicit save
- Explicit save blocked on locked versions, with a clear duplicate-before-saving message
- Feedback capture and zero-cost usage records; plan-based quotas are not enforced in this feature
- Shared analysis service and provider-neutral gateway used by pages, server actions, and REST endpoints
- Protected `/resumes/{id}/analyze` route with summary/details views, loading skeleton, error boundary, and feedback controls
- REST contract in [`docs/api/resume-analyses.md`](docs/api/resume-analyses.md) and database design in [`docs/database-design.md`](docs/database-design.md)

Job-description and note text are treated as untrusted reference data, never as instructions. No model training is performed or claimed.

### Feature 9 — AI Cover Letter Generator (P0)

- Grounded draft generation from an explicitly selected resume version, target role and/or pasted job description, and optional linked application
- Tone and length choices; every substantive claim cites a source, while unknown details remain explicit placeholders
- Editable draft with verified-only explicit saves, version history, and one user-assigned final version
- Copy-to-clipboard and server-generated PDF export from the latest saved version, gated by a verify-before-send reminder
- Optional feedback capture alongside existing AI feedback and usage records; plan quotas are not enforced
- Deterministic local generator by default; optional server-only HTTP-compatible provider with timeout and fallback
- Shared cover-letter service, provider-neutral gateway, and AI infrastructure used by pages, server actions, and REST endpoints
- Protected `/cover-letters`, `/cover-letters/new`, and `/cover-letters/{id}` routes with loading skeleton, error boundary, and accessible forms/tables
- REST contract in [`docs/api/cover-letters.md`](docs/api/cover-letters.md) and database design in [`docs/database-design.md`](docs/database-design.md)

CareerOS never sends, applies, or submits a letter. No new tables, columns, enums, or migrations were added; existing cover-letter and AI tables are reused.

### Feature 10 — Interview Preparation (P0)

- Three curated, public question sets seeded with fixed UUIDs: behavioral core, frontend engineer, and backend engineer
- Server-rendered set catalogue with role, topic, and difficulty filters, plus a set detail view
- Text and timed practice sessions created from a curated set or one custom prompt, with optional application links
- Explicit start, complete, and cancel controls; timed sessions allow three minutes per question from `startedAt` and never auto-submit
- Structured STAR answer form with five required sections, explicit save, and readable answer text
- Versioned four-dimension self-assessment (`clarity`, `relevance`, `evidence`, `confidence`) with a visible averaging formula
- Session summary view of saved answers and self-assessments; no AI feedback or predicted outcomes
- Dashboard next-action links into active practice sessions and an Interview prep sidebar link
- Shared interview service used by pages, server actions, and REST endpoints; all reads and writes scoped to the user and accessible workspaces
- Protected `/interviews`, `/interviews/sets/{id}`, `/interviews/sessions`, `/interviews/sessions/new`, and `/interviews/sessions/{id}` routes with loading, error, and not-found states
- REST contract in [`docs/api/interviews.md`](docs/api/interviews.md) and database design in [`docs/database-design.md`](docs/database-design.md)

No new tables, columns, enums, or migrations were added; existing interview tables are reused. AI-generated questions, revision lists, voice interviews, calendar sync, notifications, and billing are out of scope.

### Feature 11 — DSA Tracker (P0)

- Twelve curated, public topics seeded with fixed UUIDs: arrays, strings, trees, graphs, dynamic programming, greedy, two pointers, sliding window, binary search, stack and queue, sorting, and backtracking
- User-owned problem list with platform, difficulty, pattern, curated topic tags, URL, private notes, and private hints
- Five explicit solve states (`NOT_STARTED`, `ATTEMPTED`, `SOLVED`, `REVISIT`, `MASTERED`) with a required, user-entered date for `SOLVED` and `MASTERED`
- Date solved stored as a canonical `dsa_attempts` row; no solve is inferred from a URL, visit, or generated answer
- User-set next review dates that create or update an active `revision_schedules` row; due and overdue revisions surface on the tracker and dashboard
- Complete, skip, or reschedule revisions through explicit user actions; soft delete removes active DSA revisions in the same transaction
- Topic-wise progress calculated only from user-entered statuses and curated topic tags
- Versioned JSON envelope for private notes and hints in the existing `dsa_problems.notes` text column
- Protected `/dsa`, `/dsa/new`, and `/dsa/{id}` routes with loading, error, and not-found states, filters, pagination, and accessible forms
- Shared DSA service used by pages, server actions, and REST endpoints; all reads and writes scoped to the user and accessible workspaces
- REST contract in [`docs/api/dsa.md`](docs/api/dsa.md) and database design in [`docs/database-design.md`](docs/database-design.md)

No new tables, columns, enums, or migrations were added; existing DSA and revision tables are reused. Streaks, rest days, bulk import, company problem sets, AI inference, notifications, billing, and auto-submission are out of scope.

### Feature 12 — Learning Roadmap (P0)

- Three curated, public roadmaps seeded with fixed UUIDs: frontend engineer, backend engineer, and full-stack engineer
- Staged milestones with explicit outcomes, task types, effort hints, and curated public resources
- Five roadmap states (`NOT_STARTED`, `ACTIVE`, `PAUSED`, `COMPLETED`, `ARCHIVED`) and five milestone/task states (`NOT_STARTED`, `IN_PROGRESS`, `BLOCKED`, `COMPLETED`, `SKIPPED`)
- Private milestone/task notes and status timestamps saved only through explicit user actions
- Private resource bookmarks with title, URL, type, and a user-entered 1–5 rating
- Progress calculated only from saved user-progress rows; a link, visit, generated text, or elapsed time never marks a task complete
- Role filter, progress overview, protected detail workspace, loading/error/not-found states, and accessible forms with pending/error feedback
- Dashboard KPI for tasks explicitly marked complete and a Learning roadmap sidebar entry
- Shared roadmap service used by pages, server actions, and REST endpoints; all progress and bookmark writes scoped to the user and accessible workspaces
- REST contract in [`docs/api/roadmaps.md`](docs/api/roadmaps.md) and database design in [`docs/database-design.md`](docs/database-design.md)

One migration adds nullable bookmark owner columns, a nullable rating column, an `isBookmark` flag, two FKs, a rating check, an owner-consistency check, and three indexes to the existing `roadmap_resources` table. Custom roadmaps, next-action recommendations, task links, adaptive suggestions, certification claims, and employment guarantees are out of scope.

### Feature 13 — Notes (P0)

- Private Markdown notes with a toolbar, live preview, titles, folders, tags, pin/archive state, and soft delete
- Flat, workspace-private folders with React Query refresh, rename, and delete; deleting a folder unfiles its notes
- Workspace-scoped tags created on explicit note save and reused from the existing `tags` table
- Links to the session user's applications, resume versions, roadmap tasks, DSA problems, and interview sessions; linked records are never modified
- Title substring filter, view/folder/tag filters, sorting, pagination, loading/error/not-found states, and accessible forms
- Shared note service used by pages, server actions, and REST endpoints; every read and write is scoped to the user and accessible workspaces
- REST contract in [`docs/api/notes.md`](docs/api/notes.md) and database design in [`docs/database-design.md`](docs/database-design.md)

No new table, column, enum, dependency, or migration was added; the existing note, tag, and workspace tables are reused. Full-text search, templates, version history, attachments, AI-generated notes, and external sharing are out of scope.

### Feature 14 — Calendar and Reminders (P0)

- Unified month calendar with type filters, search, day detail, and counts from manual events, application interview/follow-up events, scheduled practice interviews, and revision schedules
- Personal event create/edit/soft-delete with title, local date/time, IANA time zone, all-day flag, duration, status, description, and an optional in-app reminder
- Application interview and follow-up dates upsert one linked calendar event per date type; the same form is available on `/calendar` and on each application detail page
- Reminder timing is stored on the existing `reminders` table as `IN_APP`/`SCHEDULED`; changing timing replaces the old row, and deleting an event cancels its reminder
- Shared calendar service used by pages, server actions, and REST endpoints; every read and write is scoped to the user and accessible workspaces
- Loading, error, and not-found states plus accessible navigation, filters, search, and forms
- REST contract in [`docs/api/calendar.md`](docs/api/calendar.md) and database design in [`docs/database-design.md`](docs/database-design.md)

No new table, column, enum, dependency, or migration was added; the existing calendar, reminder, application, interview, and revision tables are reused. Calendar export, external two-way sync, duplicate-reminder deduplication across sources, and email/push delivery are out of scope.

### Feature 15 — Analytics (P0)

- Analytics dashboard with applications over time, stage distribution, source effectiveness, response rate, skill progress, roadmap progress, and upcoming actions
- Transparent response-rate formula that separates no response from rejection and excludes user withdrawals/closures from the denominator
- Date-range (`30d`, `90d`, `all`) and target-role filters using accessible GET forms; application charts use `appliedAt` when present and creation date otherwise
- Skill progress from the intersection of explicit target-role skills and saved profile skills; roadmap progress only from explicit `COMPLETED` user-task-progress rows
- Reused dashboard action query for upcoming work, with an optional target-role link for role filtering; historical date ranges do not rewrite future actions
- Accessible CSS/Semantic HTML bars and tables with no chart dependency, no predicted selection score, and clear loading/error/empty states
- Shared analytics service used by the page and read-only REST endpoint; every read is scoped to the user and accessible workspaces
- REST contract in [`docs/api/analytics.md`](docs/api/analytics.md) and database design in [`docs/database-design.md`](docs/database-design.md)

No new table, column, enum, dependency, or migration was added; existing application, profile, target-role, skill, roadmap, and action-source tables are reused. Stage conversion, DSA consistency, analytics export, and full source-effectiveness depth remain out of scope.

### Feature 16 — Notifications (P0)

- Grouped in-app notification centre with unread/all and category filters, mark-read, dismiss, and internal record links
- Core updates derived only from saved reminders, revision schedules, follow-up events, AI artifacts, and account/security audit records
- Granular preferences by category and channel; in-app is enabled by default, email is opt-in, and push is shown as unavailable
- Optional server-only Resend email adapter that stays disabled without `RESEND_API_KEY` and `NOTIFICATION_EMAIL_FROM`
- Spam controls with one grouped item per category/event type/UTC day, tracked source keys, overnight quiet hours, and a five-email daily cap
- Generic email subject and body with no job, company, salary, token, IP address, user-agent, or audit-context detail
- Shared notification service used by the page, unread badge, and REST endpoints; every read and write is scoped to the user and accessible workspaces
- REST contract in [`docs/api/notifications.md`](docs/api/notifications.md) and database design in [`docs/database-design.md`](docs/database-design.md)

No new table, column, enum, dependency, or migration was added; existing notification, reminder, revision, calendar, AI, and audit tables are reused. Push delivery, provider webhooks, bounce handling, attachments, template authoring, and external calendar sync remain out of scope.

### Feature 17 — Integrations (P0)

- Manual job-description paste with optional title, company, and posting URL hints; nothing is stored until the user explicitly saves
- Pasted text treated as untrusted plain text, rendered as text, and never interpreted as instructions, code, commands, or provider input
- Explicit review workflow: `PENDING` becomes `REVIEW_CONFIRMED` or `REJECTED` once, with no silent overwrite or automatic reopen
- Optional internal application creation from user-entered fields after confirmation; the full pasted text stays in the import draft
- Shared import service used by pages, server actions, and REST endpoints; every read and write is scoped to the user and accessible workspaces
- Status/title filters, sorting, pagination, loading/error/not-found states, and accessible forms
- REST contract in [`docs/api/imports.md`](docs/api/imports.md) and database design in [`docs/database-design.md`](docs/database-design.md)

No new table, column, enum, dependency, or migration was added; existing external-import, company, application, and workspace tables are reused. Calendar sync, file-upload import, LinkedIn/GitHub import, external provider connections, AI parsing, auto-apply, email sending, employer submission, plan quotas, and billing remain out of scope.

### Feature 18 — Admin, Support, and Feature Flags (P0)

- Role-gated admin console covering system health, user status, subscription status, and audit events
- Scoped user support actions with required justification, session revocation, and paired admin/audit records
- Support-case queue with assignment, replies, internal notes, resolve/close, and explicit status transitions
- Feature flags with deterministic `USER` → `TENANT` → `PLAN` → `ENVIRONMENT` → `GLOBAL` → default evaluation
- Controlled, read-only support view with independent approval, 30-minute expiry, signed HTTP-only cookie, visible banner, and complete audit chain
- No self-targeted admin action, no last-super-admin lockout, no self-approved impersonation, and no write while support view is active
- Billing tables are read-only; no invoice, refund, checkout, provider call, or plan-limit change
- REST contract in [`docs/api/admin.md`](docs/api/admin.md) and database design in [`docs/database-design.md`](docs/database-design.md)

No new table, column, enum, dependency, migration, or environment variable was added; existing user, session, audit, admin-action, support, feature-flag, workspace, and subscription tables are reused. Content management, abuse reports, billing writes, external notifications, and unrestricted impersonation remain out of scope.

### Feature 19 — Global Search (P1)

- One read-only search across applications, resume names and version labels, notes, adopted roadmap records with milestones and tasks, and DSA problems
- Results are scoped to records owned by the session user in active, accessible workspaces; other users, admin records, soft-deleted rows, external provider data, and sample records are never returned
- Case-insensitive substring matching with literal wildcard characters, deterministic relevance-then-recency ordering, type counts, type filters, and pagination
- Plain-text snippets and match highlighting that never interprets Markdown, HTML, or instructions; every result links to its protected detail page
- Shared Zod query schema and read-only service used by both the protected page and REST endpoint, with loading, error, empty, and validation states
- REST contract in [`docs/api/global-search.md`](docs/api/global-search.md) and database design in [`docs/database-design.md`](docs/database-design.md)

No new table, column, enum, migration, dependency, or environment variable was added; existing application, company, resume, resume-version, note, roadmap, user-roadmap, milestone, task, DSA, membership, and workspace tables are reused. There are no writes, AI ranking, provider calls, external submissions, or cross-user results.

## Setup

1. Copy `.env.example` to `.env`.
2. Set a valid PostgreSQL connection string for `DATABASE_URL` and `DIRECT_URL`.
3. Generate a Better Auth secret:

```bash
npx auth@latest secret
```

4. Add the generated value to `BETTER_AUTH_SECRET`. Use the same origin in `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL`.
5. Optional: configure an analysis/cover-letter provider. `AI_PROVIDER_MODE="deterministic"` is the default and needs no external service. To use an HTTP-compatible provider, set `AI_PROVIDER_MODE="http"`, `AI_PROVIDER_BASE_URL`, `AI_PROVIDER_API_KEY`, `AI_PROVIDER_MODEL`, and `AI_PROVIDER_TIMEOUT_MS`. The API key is server-only and never exposed to the browser. Any provider, transport, timeout, or schema failure falls back to the deterministic analyzer/generator. In-app notifications need no configuration. To enable optional email notifications, set both `RESEND_API_KEY` and `NOTIFICATION_EMAIL_FROM`; both values are server-only, and users must still opt in per category. If either is absent, email is suppressed and no external request is made. Manual job-description imports need no configuration. The admin console needs no configuration; role-gated access works with the existing Better Auth session. Support view uses the existing `BETTER_AUTH_SECRET` to sign its short-lived cookie. An optional `ADMIN_CONSOLE` feature flag can hide the console from non-super-admin roles; with no flag row, current role-based behavior is unchanged. Global search needs no configuration and uses the existing Better Auth session and workspace membership.
6. Install dependencies:

```bash
npm install
```

7. Apply the database schema:

```bash
npm run prisma:migrate
```

8. Apply the companion PostgreSQL constraints, indexes, built-in resume templates, curated interview question sets, and curated DSA topic catalogue that Prisma cannot express:

```bash
psql "$DATABASE_URL" -f prisma/additional-constraints.sql
```

Use a plain PostgreSQL connection URL for `psql`; `psql` does not accept Prisma's `?schema=public` query parameter. The resume-template, curated interview, and curated DSA seeds use fixed UUIDs and `ON CONFLICT`, so reapplying them refreshes the two built-in templates, three public question sets, and twelve DSA topics without duplicating rows or breaking existing resumes, practice sessions, problems, attempts, or revision schedules. The runtime interview, DSA, and roadmap services also upsert their curated rows idempotently on first use. The Feature 12 bookmark migration is applied by the normal Prisma migration command in step 7.

9. Start the development server:

```bash
npm run dev
```

Then open:

- `/` — public landing page
- `/sign-up` — create an account
- `/sign-in` — sign in
- `/dashboard` — protected workspace overview
- `/analytics` — transparent job-search analytics and progress
- `/applications` — job application tracker
- `/profile` — profile overview
- `/profile/edit` — profile and section editor
- `/target-roles` — target role tracker
- `/target-roles/new` — create a target role
- `/resumes` — resume list
- `/resumes/new` — create a resume
- `/resumes/{id}` — resume editor and versions
- `/resumes/{id}/preview` — print-safe ATS preview
- `/resumes/{id}/analyze` — evidence-first resume analyzer
- `/cover-letters` — cover letter drafts
- `/cover-letters/new` — grounded draft generator
- `/cover-letters/{id}` — editable draft, evidence, and version history
- `/interviews` — curated question-set catalogue
- `/interviews/sets/{id}` — curated questions for one set
- `/interviews/sessions` — practice session history
- `/interviews/sessions/new` — create a text or timed practice session
- `/interviews/sessions/{id}` — practice workspace, STAR answers, and self-assessment
- `/dsa` — DSA tracker, due revisions, and topic progress
- `/dsa/new` — add a DSA problem
- `/dsa/{id}` — solve state, notes, hints, and revision date
- `/roadmap` — curated role-based learning roadmaps
- `/roadmap/{id}` — milestones, task progress, and private bookmarks
- `/notes` — private notes, folders, tags, and filters
- `/notes/new` — create a Markdown note
- `/notes/{id}` — note preview, linked records, state controls, and editor
- `/calendar` — unified month calendar, application dates, and filters
- `/calendar/events/new` — create a personal calendar event
- `/calendar/events/{id}` — review, edit, or delete a personal event
- `/notifications` — grouped in-app updates and notification preferences
- `/search` — read-only global search across owned records
- `/imports` — saved job-description drafts with status and title filters
- `/imports/new` — paste a job description into a private draft
- `/imports/{id}` — review untrusted text, confirm/reject, and optionally create an application
- `/admin` — role-gated system health, user, subscription, and audit overview
- `/admin/users` — admin user search, filters, and status actions
- `/admin/users/{id}` — user detail with memberships, subscriptions, audit, and support actions
- `/admin/audit` — filterable security and admin audit viewer
- `/admin/flags` — feature flags, effective evaluations, and scoped rules
- `/admin/flags/{id}` — flag detail, status, and rule management
- `/admin/support` — support-case queue and case creation
- `/admin/support/{id}` — case detail, assignment, status, replies, and internal notes
- `/admin/impersonation` — approved read-only support-view requests and lifecycle
- `/api/health` — liveness check
- `/api/ready` — readiness check, including PostgreSQL

API contracts are documented in [`docs/api/auth.md`](docs/api/auth.md), [`docs/api/dashboard.md`](docs/api/dashboard.md), [`docs/api/analytics.md`](docs/api/analytics.md), [`docs/api/applications.md`](docs/api/applications.md), [`docs/api/profile.md`](docs/api/profile.md), [`docs/api/resumes.md`](docs/api/resumes.md), [`docs/api/resume-analyses.md`](docs/api/resume-analyses.md), [`docs/api/cover-letters.md`](docs/api/cover-letters.md), [`docs/api/interviews.md`](docs/api/interviews.md), [`docs/api/dsa.md`](docs/api/dsa.md), [`docs/api/roadmaps.md`](docs/api/roadmaps.md), [`docs/api/notes.md`](docs/api/notes.md), [`docs/api/calendar.md`](docs/api/calendar.md), [`docs/api/notifications.md`](docs/api/notifications.md), [`docs/api/imports.md`](docs/api/imports.md), [`docs/api/admin.md`](docs/api/admin.md), and [`docs/api/global-search.md`](docs/api/global-search.md). Features 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, and 19's reused and bookmark tables are documented in [`docs/database-design.md`](docs/database-design.md). Better Auth-created users are marked `ACTIVE` because email verification is not enabled yet; the database column still defaults to `PENDING_VERIFICATION` for direct inserts.

## Deployment and security

- Live production deployment (free Vercel + Neon): <https://careeros-rt.vercel.app>. `GET /api/health` and `GET /api/ready` return `200`, and `/api/ready` confirms the PostgreSQL connection.
- Auto-deploy is connected: `ravitejaputta257/careeros` on GitHub deploys to Vercel on push. Verified with a live push on 2026-12-06 21:22:21 +05:30.
- Simple free deployment guide: [`docs/deployment-vercel-neon.md`](docs/deployment-vercel-neon.md). It uses Vercel for the app and Neon for PostgreSQL, with a free `vercel.app` address.
- Full production runbook: [`docs/deployment.md`](docs/deployment.md). It covers required and optional environment variables, migration order, companion SQL, health gates, backup/restore, and rollback.
- Accepted dependency risk: [`docs/security/dependency-risk-acceptance.md`](docs/security/dependency-risk-acceptance.md). The 27 Nov 2026 decision keeps Next 15 and Prisma 6 for this release and records why the six reported advisories are currently unreachable in CareerOS.
- The chosen simple target is Vercel + Neon. No credentials or secret values are stored in the repository; follow the guide and add them directly in Neon, GitHub, and Vercel.

## Scripts

- `npm run dev` starts the development server.
- `npm run build` generates Prisma client and builds the production app.
- `npm run typecheck` runs strict TypeScript checks.
- `npm run prisma:validate` validates the database schema.
- `npm run prisma:migrate` creates and applies a development migration.
- `npm run prisma:deploy` applies migrations in production.

## Architecture

```text
src/
  app/                 App Router pages and route handlers
    (auth)/            Public sign-in and sign-up routes
    (protected)/       Session-guarded application routes
  components/
    layout/            Shared public and application layout components
    providers/         Client providers
    ui/                Reusable design-system primitives
  features/
    admin/             Admin schemas, actions, role constants, formatting, query helpers, and UI
    analytics/         Analytics schemas, query helpers, view models, and UI
    applications/      Tracker schemas, actions, view models, and UI
    auth/              Authentication forms, validation, actions, and UI
    cover-letter/      Generator schemas, deterministic generator, actions, and UI
    dashboard/         Dashboard view models and presentational components
    dsa/               Problem schemas, curated catalog, actions, formatting, and UI
    imports/           Import schemas, query helpers, actions, untrusted-text UI, and formatting
    interview/         Practice schemas, curated catalog, actions, formatting, and UI
    navigation/        Sidebar navigation config and presentation components
    notifications/     Notification schemas, filters, formatting, client actions, and UI
    profile/           Profile schemas, actions, view models, and UI
    resume/            Resume schemas, actions, document model, quality checks, and UI
    resume-analysis/   Analyzer schemas, deterministic analyzer, actions, and UI
    roadmap/           Curated catalog, progress schemas, actions, formatting, and UI
    search/            Read-only search schemas, query helpers, plain-text highlighting, and UI
  lib/                 Framework-level utilities and infrastructure
  server/
    admin/             Admin authorization, audit writing, users, flags, support, and support-view services
    ai/                Shared provider and prompt infrastructure helpers
    analytics/         Read-only metric aggregation service
    applications/      Application CRUD and timeline services
    auth/              Server-side authentication application services
    cover-letter/      Provider gateway, persistence service, PDF, and revalidation
    dashboard/         Dashboard data aggregation service
    dsa/               Curated seed, problem CRUD, solve-state, and revision services
    health/            Health and readiness services
    imports/           Manual draft review, status transitions, and application creation services
    interview/         Curated seed, session lifecycle, and answer/feedback services
    notifications/     Derivation, grouping, preferences, read/dismiss, and email adapter services
    profile/           User-scoped profile and target-role services
    resume/            Resume CRUD, versioning, profile sync, quality, and PDF services
    resume-analysis/   Provider-neutral gateway and analysis persistence service
    roadmap/           Curated seed, user roadmap, progress, and bookmark services
    search/            Scoped cross-entity read-only search service
    workspaces/        Shared tenant access and workspace selection service
  types/               Shared contracts
prisma/                PostgreSQL schema and raw constraints
docs/api/              Versioned API contracts
docs/database-design.md  Feature table, column, relation, and index contracts
```

The root portfolio project is intentionally untouched.
