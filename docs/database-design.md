# CareerOS feature database design

Version: `5.6` · Features: AI Resume Analyzer (P0), AI Cover Letter Generator (P0), Interview Preparation (P0), DSA Tracker (P0), Learning Roadmap (P0), Notes (P0), Calendar and Reminders (P0), Analytics (P0), Notifications (P0), Integrations (P0), Admin, Support, and Feature Flags (P0)

Features 8, 9, 10, 11, 13, 14, 15, 16, 17, and 18 add **no new tables, columns, enums, or migrations**. They reuse the AI infrastructure, resume, application, cover-letter, interview, DSA, revision, note, tag, calendar, reminder, notification, external-import, workspace, profile, target-role, skill, and roadmap tables that already exist in `prisma/schema.prisma`. Feature 12 adds bookmark columns to the existing `roadmap_resources` table through `prisma/migrations/20261126120000_roadmap_resource_bookmarks/migration.sql`, but introduces no new table. This document records every table and column these features read or write, plus their data types, defaults, relations, indexes, constraints, foreign keys, and cascade rules. The Feature 8 section remains the canonical description of the shared AI infrastructure; later sections document feature-specific writes. Feature 10, 11, 12, 13, 14, 15, 16, 17, and 18 tables are also described in their own sections at the end.

All identifiers are quoted in raw SQL because Prisma maps model names to `snake_case` tables but keeps field names as `camelCase` columns.

## Feature 8 scope and write behaviour

| Table | Read | Write | Feature 8 purpose |
|---|---|---|---|
| `tenants` | Yes | No | Workspace scope and access check. |
| `users` | Yes | No | Owner scope and session user. |
| `resumes` | Yes | No | Resolve the resume and its accessible tenant. |
| `resume_versions` | Yes | Yes | Read locked state; touch `updatedAt` on explicit save. |
| `resume_sections` | Yes | Yes | Read source facts; one section content update on explicit save. |
| `background_jobs` | No | Yes | Synchronous, completed job envelope for the analysis run. |
| `ai_jobs` | No | Yes | AI job metadata, input, and result snapshot. |
| `ai_providers` | No | Yes | Provider catalog row, upserted by provider key. |
| `prompt_templates` | No | Yes | Prompt catalog row, upserted by prompt key. |
| `prompt_versions` | No | Yes | Versioned prompt and one-active-version invariant. |
| `ai_artifacts` | Yes | Yes | The analysis artifact, including content and suggestion states. |
| `ai_artifact_sources` | Yes | Yes | Cited source facts attached to the artifact. |
| `ai_feedback` | Yes | Yes | Suggestion decisions and user rating feedback. |
| `ai_usage_records` | No | Yes | Usage record with estimated token counts and zero cost. |

The analysis request writes `background_jobs`, `ai_jobs`, `ai_artifacts`, `ai_artifact_sources`, and `ai_usage_records` in one Prisma transaction after the provider result has been produced. Suggestion-state updates write `ai_artifacts.content` and optionally append `ai_feedback`. Explicit save writes `resume_sections.content`, `resume_versions.updatedAt`, `ai_artifacts.content`, and an `ACCEPT` feedback row in one transaction. Rating feedback appends one `RATE` row.

No queue worker is involved in Feature 8: `background_jobs.status` and `ai_jobs.status` are set to `SUCCEEDED` in the same request. Deterministic provider model name and key are `careeros-deterministic-v1`. The provider config JSON records `mode`, `usesExternalData`, and `usedForModelTraining: false`. No model training is performed or claimed.

## Enums used

| PostgreSQL enum | Values |
|---|---|
| `AIProviderStatus` | `ACTIVE`, `INACTIVE`, `DEGRADED` |
| `PromptTemplateStatus` | `DRAFT`, `ACTIVE`, `DEPRECATED`, `ARCHIVED` |
| `BackgroundJobType` | `AI_ANALYSIS`, `AI_COVER_LETTER`, `AI_INTERVIEW_FEEDBACK`, `RESUME_EXPORT`, `DOCUMENT_IMPORT`, `NOTIFICATION_DELIVERY`, `ANALYTICS_REFRESH` |
| `BackgroundJobStatus` | `QUEUED`, `RUNNING`, `SUCCEEDED`, `FAILED`, `RETRYING`, `DEAD_LETTER`, `CANCELED` |
| `AIJobType` | `RESUME_ANALYSIS`, `COVER_LETTER_GENERATION`, `INTERVIEW_FEEDBACK`, `ROADMAP_SUGGESTION`, `SKILL_GAP_ANALYSIS`, `JOB_DESCRIPTION_SUMMARY` |
| `AIJobStatus` | `QUEUED`, `RUNNING`, `SUCCEEDED`, `FAILED`, `RETRYING`, `CANCELED` |
| `AIArtifactType` | `RESUME_ANALYSIS`, `COVER_LETTER_DRAFT`, `INTERVIEW_FEEDBACK`, `SKILL_GAP`, `ROADMAP_SUGGESTION`, `JOB_SUMMARY` |
| `AIArtifactStatus` | `DRAFT`, `READY`, `NEEDS_REVIEW`, `ACCEPTED`, `REJECTED`, `EXPIRED`, `FAILED` |
| `AIArtifactSourceType` | `RESUME_VERSION`, `PROFILE_ITEM`, `APPLICATION`, `JOB_DESCRIPTION`, `INTERVIEW_ANSWER`, `ROADMAP_TASK`, `NOTE` |
| `AIFeedbackType` | `ACCEPT`, `EDIT`, `REJECT`, `RATE`, `REPORT` |
| `UsageFeature` | `AI_ANALYSIS`, `AI_COVER_LETTER`, `AI_INTERVIEW_FEEDBACK`, `RESUME_EXPORT`, `DOCUMENT_IMPORT`, `CALENDAR_SYNC` |
| `ResumeVersionStatus` | `DRAFT`, `ACTIVE`, `ARCHIVED`, `SUBMITTED` |
| `ResumeSectionType` | `SUMMARY`, `EXPERIENCE`, `EDUCATION`, `PROJECTS`, `SKILLS`, `CERTIFICATIONS`, `AWARDS`, `PUBLICATIONS`, `LANGUAGES`, `LINKS`, `CUSTOM` |

Feature 8 uses `AI_ANALYSIS`, `SUCCEEDED`, `RESUME_ANALYSIS`, `NEEDS_REVIEW`, `RESUME_VERSION`/`PROFILE_ITEM`/`JOB_DESCRIPTION`, `ACCEPT`/`EDIT`/`REJECT`/`RATE`, and `AI_ANALYSIS` usage. Feature 9 additionally uses `AI_COVER_LETTER`, `COVER_LETTER_GENERATION`, `COVER_LETTER_DRAFT`, `APPLICATION`/`NOTE` source types, and `AI_COVER_LETTER` usage.

## Column conventions

- UUID primary keys use Prisma's client-side `@default(uuid())`; there is no database `DEFAULT` expression for these columns.
- `createdAt` uses `@default(now())` and maps to a database default of `CURRENT_TIMESTAMP`.
- `updatedAt` uses Prisma's `@updatedAt` and is written by Prisma; the database has no update trigger for it.
- `jsonb` columns are typed as `Json` in Prisma and validated by the application before being written.
- `numeric(18, 8)` columns are typed as `Decimal` in Prisma.

---

## `tenants` (read-only scope source)

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `name` | `varchar(255)` | No | — | Workspace name. |
| `slug` | `varchar(100)` | No | — | Unique. |
| `plan` | enum `Plan` | No | `FREE` | Subscription plan. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

Relations: `memberships`, `resumes`, `ai_jobs`, `ai_artifacts`, `ai_usage_records`, and other tenant-scoped records. Feature 8 only reads tenant IDs through `getAccessibleWorkspaces(userId)`.

Indexes and constraints: `PRIMARY KEY (id)`, `UNIQUE (slug)`, plus tenant indexes defined by other features. Feature 8 does not modify this table.

## `users` (read-only scope source)

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `name` | `varchar(255)` | No | — | Display name. |
| `email` | `varchar(255)` | No | — | Unique login email. |
| `emailVerified` | `boolean` | No | `false` | Better Auth field. |
| `image` | `varchar(1024)` | Yes | — | Avatar URL. |
| `timezone` | `varchar(100)` | Yes | — | Used for `createdLabel`/`updatedLabel`. |
| `status` | enum `UserStatus` | No | `PENDING_VERIFICATION` | Better Auth-created users are set to `ACTIVE` by the auth service. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

Relations: `memberships`, `resumes`, `ai_jobs`, `ai_artifacts`, `ai_feedback`, `ai_usage_records`, and other user-scoped records. Feature 8 filters every query by `userId` from the session.

Indexes and constraints: `PRIMARY KEY (id)`, `UNIQUE (email)`, plus user indexes defined by other features. Feature 8 does not modify this table.

---

## `resumes`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`. |
| `userId` | `uuid` | No | — | FK to `users.id`. |
| `name` | `varchar(255)` | No | — | Resume name. |
| `templateId` | `uuid` | Yes | — | FK to `resume_templates.id`. |
| `isDefault` | `boolean` | No | `false` | One default per active user resume. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |
| `deletedAt` | `timestamptz(6)` | Yes | — | Soft-delete marker. |

### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |
| `templateId` | `resume_templates.id` | `SET NULL` | `CASCADE` |

Inverse relation: `versions ResumeVersion[]`.

### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (templateId)`, `INDEX (isDefault)`.
- Partial unique index from `prisma/additional-constraints.sql`: `resumes_one_default_per_user_uq ON "resumes" ("userId") WHERE "isDefault" = TRUE AND "deletedAt" IS NULL`.
- Application rule: analyses are only visible while `deletedAt IS NULL`.

## `resume_versions`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `resumeId` | `uuid` | No | — | FK to `resumes.id`. |
| `versionNumber` | `integer` | No | — | Monotonic per resume. |
| `label` | `varchar(255)` | Yes | — | Optional user label. |
| `status` | enum `ResumeVersionStatus` | No | `DRAFT` | `SUBMITTED` and archived submitted versions are locked. |
| `isLocked` | `boolean` | No | `false` | Compatibility lock flag. |
| `sourceProfileSnapshot` | `jsonb` | Yes | — | Profile data captured when the version was created. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Feature 8 sets this explicitly on explicit save. |

### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `resumeId` | `resumes.id` | `CASCADE` | `CASCADE` |

Inverse relations: `sections ResumeSection[]`, `exports ResumeExport[]`, `applicationArtifacts ApplicationArtifact[]`.

### Indexes and constraints

- `PRIMARY KEY (id)`.
- `UNIQUE (resumeId, versionNumber)`.
- `INDEX (resumeId)`, `INDEX (status)`.
- Application lock rule: `canEdit` is false when status is `SUBMITTED` or `isLocked` is true. Feature 8 returns `409 CONFLICT` if a save is attempted on a locked version.

## `resume_sections`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `resumeVersionId` | `uuid` | No | — | FK to `resume_versions.id`. |
| `type` | enum `ResumeSectionType` | No | — | Section kind. |
| `title` | `varchar(255)` | Yes | — | Optional display title. |
| `content` | `jsonb` | No | — | Structured text, items, and source metadata. |
| `sortOrder` | `integer` | No | `0` | Display order. |
| `visible` | `boolean` | No | `true` | Hidden sections are excluded from analysis facts. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Prisma-managed update time. |

### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `resumeVersionId` | `resume_versions.id` | `CASCADE` | `CASCADE` |

### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (resumeVersionId)`, `INDEX (type)`, `INDEX (sortOrder)`.
- `content` is validated with the Feature 7 Zod section schema before an explicit save writes it.

---

## `background_jobs`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `tenantId` | `uuid` | Yes | — | FK to `tenants.id`. |
| `userId` | `uuid` | Yes | — | FK to `users.id`. |
| `type` | enum `BackgroundJobType` | No | — | Feature 8 uses `AI_ANALYSIS`. |
| `status` | enum `BackgroundJobStatus` | No | `QUEUED` | Feature 8 writes `SUCCEEDED`. |
| `payload` | `jsonb` | No | — | Resume ID, version ID, fingerprint, prompt metadata, and lengths. |
| `attempts` | `integer` | No | `0` | Feature 8 writes `1`. |
| `maxAttempts` | `integer` | No | `3` | Retry ceiling. |
| `runAt` | `timestamptz(6)` | Yes | — | Feature 8 writes the generated-at timestamp. |
| `lockedAt` | `timestamptz(6)` | Yes | — | Feature 8 writes the generated-at timestamp. |
| `completedAt` | `timestamptz(6)` | Yes | — | Feature 8 writes the generated-at timestamp. |
| `failedAt` | `timestamptz(6)` | Yes | — | Not used by Feature 8. |
| `error` | `text` | Yes | — | Not used by Feature 8. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `SET NULL` | `CASCADE` |
| `userId` | `users.id` | `SET NULL` | `CASCADE` |

Inverse relations: `aiJob AIJob?`, `fileProcessingJobs FileProcessingJob[]`.

### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (type)`, `INDEX (status)`, `INDEX (runAt)`, `INDEX (createdAt)`.

## `ai_jobs`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `backgroundJobId` | `uuid` | No | — | Unique FK to `background_jobs.id`. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`. |
| `userId` | `uuid` | No | — | FK to `users.id`. |
| `type` | enum `AIJobType` | No | — | Feature 8 uses `RESUME_ANALYSIS`. |
| `status` | enum `AIJobStatus` | No | `QUEUED` | Feature 8 writes `SUCCEEDED`. |
| `promptVersionId` | `uuid` | Yes | — | FK to `prompt_versions.id`. |
| `aiProviderId` | `uuid` | Yes | — | FK to `ai_providers.id`. |
| `inputJson` | `jsonb` | No | — | Same payload as the background job. |
| `resultJson` | `jsonb` | Yes | — | Full analysis content snapshot. |
| `error` | `text` | Yes | — | Not used by Feature 8. |
| `startedAt` | `timestamptz(6)` | Yes | — | Generated-at timestamp. |
| `completedAt` | `timestamptz(6)` | Yes | — | Generated-at timestamp. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `backgroundJobId` | `background_jobs.id` | `CASCADE` | `CASCADE` |
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |
| `promptVersionId` | `prompt_versions.id` | `SET NULL` | `CASCADE` |
| `aiProviderId` | `ai_providers.id` | `SET NULL` | `CASCADE` |

Inverse relations: `artifacts AIArtifact[]`, `usageRecords AIUsageRecord[]`.

### Indexes and constraints

- `PRIMARY KEY (id)`.
- `UNIQUE (backgroundJobId)`.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (type)`, `INDEX (status)`, `INDEX (promptVersionId)`, `INDEX (aiProviderId)`.

## `ai_providers`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `key` | `varchar(100)` | No | — | Unique provider key; upsert target. |
| `name` | `varchar(255)` | No | — | Display name. |
| `model` | `varchar(255)` | No | — | Model or provider identifier. |
| `status` | enum `AIProviderStatus` | No | `ACTIVE` | Feature 8 writes `ACTIVE`. |
| `config` | `jsonb` | No | — | `mode`, `usesExternalData`, `usedForModelTraining: false`. |
| `costPerInputTokenUsd` | `numeric(18, 8)` | Yes | — | Feature 8 writes `0`. |
| `costPerOutputTokenUsd` | `numeric(18, 8)` | Yes | — | Feature 8 writes `0`. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

### Relations and cascade rules

No outgoing FKs. Inverse relations: `aiJobs AIJob[]`, `aiArtifacts AIArtifact[]`, `aiUsageRecords AIUsageRecord[]`, `evaluationRuns AIEvaluationRun[]`. Deleting a provider sets the referencing FK to `NULL` in those tables, except `ai_evaluation_runs`, which uses `RESTRICT`.

### Indexes and constraints

- `PRIMARY KEY (id)`.
- `UNIQUE (key)`.
- `INDEX (status)`.

## `prompt_templates`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `key` | `varchar(100)` | No | — | Unique prompt key; upsert target. |
| `name` | `varchar(255)` | No | — | Display name. |
| `type` | enum `AIJobType` | No | — | Feature 8 uses `RESUME_ANALYSIS`. |
| `status` | enum `PromptTemplateStatus` | No | `DRAFT` | Feature 8 writes `ACTIVE`. |
| `description` | `text` | Yes | — | Human-readable description. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

### Relations and cascade rules

No outgoing FKs. Inverse relation: `versions PromptVersion[]`. Deleting a template cascades to its versions.

### Indexes and constraints

- `PRIMARY KEY (id)`.
- `UNIQUE (key)`.
- `INDEX (type)`, `INDEX (status)`.

## `prompt_versions`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `templateId` | `uuid` | No | — | FK to `prompt_templates.id`. |
| `version` | `integer` | No | — | Version number, `1` for Feature 8. |
| `systemPrompt` | `text` | No | — | Evidence-first system instructions. |
| `userPromptTemplate` | `text` | No | — | User prompt template. |
| `modelParameters` | `jsonb` | No | — | Feature 8 writes `{ "temperature": 0 }`. |
| `isActive` | `boolean` | No | `false` | Feature 8 keeps version 1 active. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |

### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `templateId` | `prompt_templates.id` | `CASCADE` | `CASCADE` |

Inverse relations: `aiJobs AIJob[]`, `aiArtifacts AIArtifact[]`, `evaluationRuns AIEvaluationRun[]`. Deleting a prompt version sets the AI job/artifact FK to `NULL`; evaluation runs use `RESTRICT`.

### Indexes and constraints

- `PRIMARY KEY (id)`.
- `UNIQUE (templateId, version)`.
- `INDEX (templateId)`, `INDEX (isActive)`.
- Partial unique index from `prisma/additional-constraints.sql`: `prompt_versions_one_active_per_template_uq ON "prompt_versions" ("templateId") WHERE "isActive" = TRUE`. `ensureInfrastructure` deactivates other active versions before activating version 1.

## `ai_artifacts`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`. |
| `userId` | `uuid` | No | — | FK to `users.id`. |
| `type` | enum `AIArtifactType` | No | — | Feature 8 uses `RESUME_ANALYSIS`. |
| `status` | enum `AIArtifactStatus` | No | `DRAFT` | Feature 8 writes `NEEDS_REVIEW`. |
| `title` | `varchar(255)` | Yes | — | `Analysis · <target role>` or equivalent. |
| `content` | `jsonb` | No | — | Full validated `ResumeAnalysisContent`, including suggestion states. |
| `contentText` | `text` | Yes | — | Summary overview for text search. |
| `aiJobId` | `uuid` | Yes | — | FK to `ai_jobs.id`. |
| `promptVersionId` | `uuid` | Yes | — | FK to `prompt_versions.id`. |
| `aiProviderId` | `uuid` | Yes | — | FK to `ai_providers.id`. |
| `modelName` | `varchar(255)` | Yes | — | Provider model name. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Prisma-managed update time. |
| `deletedAt` | `timestamptz(6)` | Yes | — | Soft-delete marker. |

### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |
| `aiJobId` | `ai_jobs.id` | `SET NULL` | `CASCADE` |
| `promptVersionId` | `prompt_versions.id` | `SET NULL` | `CASCADE` |
| `aiProviderId` | `ai_providers.id` | `SET NULL` | `CASCADE` |

Inverse relations: `sources AIArtifactSource[]`, `feedback AIFeedback[]`, `applicationArtifacts ApplicationArtifact[]`, `coverLetterVersions CoverLetterVersion[]`, `interviewFeedback InterviewFeedback[]`.

### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (type)`, `INDEX (status)`, `INDEX (aiJobId)`, `INDEX (createdAt)`.
- Application rule: queries filter `deletedAt IS NULL`, `type = RESUME_ANALYSIS`, `userId`, `tenantId`, and `content.target.resumeId`.

## `ai_artifact_sources`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `artifactId` | `uuid` | No | — | FK to `ai_artifacts.id`. |
| `sourceType` | enum `AIArtifactSourceType` | No | — | Kind of cited fact. |
| `sourceId` | `uuid` | No | — | Polymorphic source UUID; no single FK target. |
| `label` | `varchar(255)` | Yes | — | Human-readable citation label. |
| `excerpt` | `text` | Yes | — | Short cited fact. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |

### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `artifactId` | `ai_artifacts.id` | `CASCADE` | `CASCADE` |

`sourceId` intentionally has no FK: it may point to a resume version, resume section, target role, target-role skill, or a generated UUID for a submitted job description.

### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (artifactId)`, `INDEX (sourceType, sourceId)`.
- Application rule: the gateway removes any citation whose source ID was not supplied in the analysis input.

## `ai_feedback`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `artifactId` | `uuid` | No | — | FK to `ai_artifacts.id`. |
| `userId` | `uuid` | Yes | — | FK to `users.id`. |
| `type` | enum `AIFeedbackType` | No | — | `ACCEPT`, `EDIT`, `REJECT`, `RATE`, `REPORT`. |
| `rating` | `integer` | Yes | — | Feature 8 writes 1–5 for `RATE`. |
| `comment` | `text` | Yes | — | Note or edited text. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |

### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `artifactId` | `ai_artifacts.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `SET NULL` | `CASCADE` |

### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (artifactId)`, `INDEX (userId)`, `INDEX (type)`.
- Raw CHECK constraint from `prisma/additional-constraints.sql`: `ai_feedback_rating_chk CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5))`.

## `ai_usage_records`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`. |
| `userId` | `uuid` | No | — | FK to `users.id`. |
| `jobId` | `uuid` | Yes | — | FK to `ai_jobs.id`. |
| `feature` | enum `UsageFeature` | No | — | Feature 8 uses `AI_ANALYSIS`. |
| `providerId` | `uuid` | Yes | — | FK to `ai_providers.id`. |
| `inputTokens` | `integer` | Yes | — | Provided by the provider or estimated for deterministic mode. |
| `outputTokens` | `integer` | Yes | — | Provided by the provider or estimated for deterministic mode. |
| `costUsd` | `numeric(18, 8)` | Yes | — | Feature 8 writes `0`. |
| `occurredAt` | `timestamptz(6)` | No | `now()` | Analysis generation time. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Row creation time. |

### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |
| `jobId` | `ai_jobs.id` | `SET NULL` | `CASCADE` |
| `providerId` | `ai_providers.id` | `SET NULL` | `CASCADE` |

### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (jobId)`, `INDEX (feature)`, `INDEX (occurredAt)`.
- Plan-based quotas are **not** enforced in Feature 8; usage rows are recorded but do not block or limit requests.

## Transaction boundaries

1. **Create analysis:** `background_jobs` → `ai_jobs` → `ai_artifacts` + `ai_artifact_sources` → `ai_usage_records`, all in one `prisma.$transaction`.
2. **Update suggestion state:** `ai_artifacts.content` and, for `ACCEPT`/`EDIT`/`REJECT`, one `ai_feedback` row in one transaction.
3. **Explicit save:** `resume_sections.content`, `resume_versions.updatedAt`, `ai_artifacts.content` with `SAVED` state, and one `ACCEPT` feedback row in one transaction.
4. **Submit rating:** one `ai_feedback` row, then the refreshed detail is read.

No analysis request or save action writes outside the user's accessible tenant and user scope.

---

## Feature 9 scope and write behaviour

Feature 9 reuses every table described above and additionally writes the existing `cover_letters` and `cover_letter_versions` tables. It does not alter `prisma/schema.prisma` or require a migration.

| Table | Read | Write | Feature 9 purpose |
|---|---|---|---|
| `tenants` | Yes | No | Workspace scope and access check. |
| `users` | Yes | No | Owner scope and session user. |
| `resumes` / `resume_versions` / `resume_sections` | Yes | No | Selected source facts; no resume edit occurs. |
| `target_roles` / `target_role_skills` | Yes | No | Optional role title, description, and skill facts. |
| `applications` | Yes | No | Optional application link, company, and role facts. |
| `background_jobs` | No | Yes | Synchronous, completed generation envelope. |
| `ai_jobs` | No | Yes | Generation job metadata, input, and result JSON. |
| `ai_providers` | No | Yes | Provider catalog row, upserted by provider key. |
| `prompt_templates` | No | Yes | Prompt catalog row, upserted by prompt key. |
| `prompt_versions` | No | Yes | Versioned prompt with one active version per template. |
| `ai_artifacts` | Yes | Yes | Structured draft content, review status, and version linkage. |
| `ai_artifact_sources` | Yes | Yes | Cited source facts attached to the draft artifact. |
| `ai_feedback` | Yes | Yes | Save decisions, status decisions, and rating feedback. |
| `ai_usage_records` | No | Yes | Zero-cost usage record with estimated token counts. |
| `cover_letters` | Yes | Yes | Draft title, status, owner, tenant, and optional application link. |
| `cover_letter_versions` | Yes | Yes | Generated and explicitly saved draft versions. |

The generation request writes `background_jobs`, `ai_jobs`, `ai_artifacts` + `ai_artifact_sources`, `cover_letters` + the first `cover_letter_versions` row, and `ai_usage_records` in one Prisma transaction after the provider result has been produced. Explicit save creates one new `cover_letter_versions` row, sets the letter to `REVIEWED`, and appends one `ai_feedback` row in one transaction. Status updates clear prior final flags before setting the selected final flag so the partial unique index remains valid. Rating feedback appends one `RATE` row. PDF export reads only stored version text and writes nothing.

Provider key and model are `careeros-deterministic-v1` for the default local generator. Provider config JSON records `mode`, `usesExternalData`, and `usedForModelTraining: false`. Optional HTTP-provider configuration is server-only. No model training is performed or claimed.

### `cover_letters`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key; client-generated UUID. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`; resolved from the owned resume and accessible workspaces. |
| `userId` | `uuid` | No | — | FK to `users.id`; taken from the session. |
| `applicationId` | `uuid` | Yes | — | FK to `applications.id`; null when no application is linked. |
| `title` | `varchar(255)` | No | — | Application-facing draft title. |
| `status` | enum `CoverLetterStatus` | No | `DRAFT` | Feature 9 writes `GENERATED`, `REVIEWED`, `FINAL`, and `ARCHIVED`. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Updated on save, rename, and status change. |
| `deletedAt` | `timestamptz(6)` | Yes | — | Soft-delete marker; feature queries require null. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |
| `applicationId` | `applications.id` | `SET NULL` | `CASCADE` |
| `id` (from `cover_letter_versions.coverLetterId`) | `cover_letter_versions` | `CASCADE` | `CASCADE` |
| `id` (from `application_artifacts.coverLetterId`) | `application_artifacts` | `SET NULL` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (applicationId)`, `INDEX (status)`.
- No user-supplied tenant or user ID is accepted; both come from session and stored records.

### `cover_letter_versions`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key; client-generated UUID. |
| `coverLetterId` | `uuid` | No | — | FK to `cover_letters.id`. |
| `versionNumber` | `integer` | No | — | Starts at `1`; increments on every explicit save. |
| `subject` | `varchar(255)` | Yes | — | Saved subject line; may fall back to the generated subject. |
| `body` | `text` | No | — | Saved letter text; the copy and PDF source of truth. |
| `tone` | enum `CoverLetterTone` | No | `STANDARD` | Stored from the generation request. Length preference lives in artifact JSON. |
| `aiArtifactId` | `uuid` | Yes | — | FK to `ai_artifacts.id`; links structured claims and sources. |
| `isFinal` | `boolean` | No | `false` | User-assigned final flag; at most one true per letter. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Version creation time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `coverLetterId` | `cover_letters.id` | `CASCADE` | `CASCADE` |
| `aiArtifactId` | `ai_artifacts.id` | `SET NULL` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `UNIQUE (coverLetterId, versionNumber)`.
- `INDEX (coverLetterId)`, `INDEX (aiArtifactId)`.
- Raw partial unique index from `prisma/additional-constraints.sql`: `cover_letter_versions_one_final_per_letter_uq ON "cover_letter_versions" ("coverLetterId") WHERE "isFinal" = TRUE`. Status updates clear other final flags before setting the target flag in the same transaction.

### Feature 9 transaction boundaries

1. **Generate draft:** `background_jobs` → `ai_jobs` → `ai_artifacts` + `ai_artifact_sources` → `cover_letters` + first `cover_letter_versions` row → `ai_usage_records`, all in one `prisma.$transaction`.
2. **Save edited version:** new `cover_letter_versions` row, `cover_letters.status = REVIEWED`, and one `ACCEPT`/`EDIT` `ai_feedback` row in one transaction.
3. **Set status:** clear all final flags for the letter, set the selected version's final flag for `FINAL`, update `cover_letters.status`, and append one `ACCEPT`/`REJECT` feedback row in one transaction.
4. **Rename or rate:** one `cover_letters.title` update or one `ai_feedback` row, then the refreshed detail is read.
5. **Export:** read-only PDF generation from a stored `cover_letter_versions.subject` and `body`; no database write.

No cover-letter request writes outside the user's accessible tenant and user scope. Plan quotas are not enforced; usage rows are recorded for auditability only.

---

## Feature 10 scope and write behaviour

Feature 10 reuses the existing interview tables in `prisma/schema.prisma`. It adds no tables, columns, enums, or migration. Curated question sets are global/public rows written by an idempotent seed; every practice record is scoped to the session user and to a workspace the user can access.

| Table | Read | Write | Feature 10 purpose |
|---|---|---|---|
| `tenants` | Yes | No | Workspace scope and access check. |
| `users` | Yes | No | Owner scope and session user. |
| `applications` | Yes | No | Optional link to a tracked company and role. |
| `question_sets` | Yes | Yes (curated seed only) | Public catalogue of curated sets. |
| `interview_questions` | Yes | Yes (curated seed only) | Curated question prompts and metadata. |
| `question_set_items` | Yes | Yes (curated seed only) | Ordered association between sets and questions. |
| `interview_sessions` | Yes | Yes | Practice session state, mode, timing, and links. |
| `interview_answers` | Yes | Yes | One answer row per question, STAR text, and elapsed time. |
| `interview_feedback` | Yes | Yes | User-owned `SELF` rubric and score per answer. |

### Enums used

| Enum | Values | Feature 10 behaviour |
|---|---|---|
| `InterviewDifficulty` | `EASY`, `MEDIUM`, `HARD` | Practice-guide label on curated questions. |
| `InterviewSessionMode` | `TEXT`, `TIMED`, `MOCK` | Feature 10 writes `TEXT` and `TIMED`; `MOCK` is unused and not offered in the UI. |
| `InterviewSessionStatus` | `SCHEDULED`, `IN_PROGRESS`, `COMPLETED`, `CANCELED` | Created as `SCHEDULED`, started by the user, then completed or canceled by the user. |
| `InterviewFeedbackSource` | `SELF`, `AI`, `COACH`, `MANUAL` | Feature 10 writes only `SELF`. No AI feedback is generated in this feature. |

### `question_sets`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. Curated rows use fixed UUIDs beginning `a0000001`–`a0000003`. |
| `tenantId` | `uuid` | Yes | — | `NULL` for curated public sets. |
| `userId` | `uuid` | Yes | — | `NULL` for curated public sets. |
| `name` | `varchar(255)` | No | — | Display name, e.g. `Behavioral core`. |
| `roleName` | `varchar(255)` | Yes | — | Target role label; `Any role` for the general set. |
| `category` | `varchar(100)` | Yes | — | `Behavioral` or `Technical`. |
| `isPublic` | `boolean` | No | `false` | Curated rows are `true`. |
| `isCustom` | `boolean` | No | `false` | Curated rows are `false`. User-created sets are not part of Feature 10. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Refreshed by the idempotent seed. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `SET NULL` | `CASCADE` |
| `userId` | `users.id` | `SET NULL` | `CASCADE` |
| `id` (from `question_set_items.questionSetId`) | `question_set_items` | `CASCADE` | `CASCADE` |
| `id` (from `interview_questions.questionSetId`) | `interview_questions` | `SET NULL` | `CASCADE` |
| `id` (from `interview_sessions.questionSetId`) | `interview_sessions` | `SET NULL` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (roleName)`, `INDEX (isPublic)`.
- Curated rows are matched by fixed ID with `ON CONFLICT ("id") DO UPDATE`; no user or tenant owns them.

### `interview_questions`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. Curated rows use fixed UUIDs beginning `b0000001`–`b0000012`. |
| `tenantId` | `uuid` | Yes | — | `NULL` for curated questions. |
| `questionSetId` | `uuid` | Yes | — | FK to `question_sets.id`; `NULL` when a question is not in a set. |
| `userId` | `uuid` | Yes | — | `NULL` for curated questions. |
| `prompt` | `text` | No | — | Question text; treated as untrusted reference text, never as instructions. |
| `category` | `varchar(100)` | Yes | — | Topic label such as `React`, `Data`, or `Learning`. |
| `difficulty` | enum `InterviewDifficulty` | No | `MEDIUM` | Practice-guide difficulty. |
| `tags` | `jsonb` | Yes | — | String array; e.g. `["react", "debugging"]`. |
| `isActive` | `boolean` | No | `true` | Inactive questions are excluded from lists and session creation. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Refreshed by the idempotent seed. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `SET NULL` | `CASCADE` |
| `questionSetId` | `question_sets.id` | `SET NULL` | `CASCADE` |
| `userId` | `users.id` | `SET NULL` | `CASCADE` |
| `id` (from `question_set_items.questionId`) | `question_set_items` | `CASCADE` | `CASCADE` |
| `id` (from `interview_answers.questionId`) | `interview_answers` | `SET NULL` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (tenantId)`, `INDEX (questionSetId)`, `INDEX (userId)`, `INDEX (category)`, `INDEX (difficulty)`.
- Raw GIN full-text index from `prisma/additional-constraints.sql`: `interview_questions_prompt_gin_idx ON "interview_questions" USING gin (to_tsvector('english', prompt))`.
- Curated rows are matched by fixed ID with `ON CONFLICT ("id") DO UPDATE`.

### `question_set_items`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `questionSetId` | `uuid` | No | — | Composite primary key part; FK to `question_sets.id`. |
| `questionId` | `uuid` | No | — | Composite primary key part; FK to `interview_questions.id`. |
| `sortOrder` | `integer` | No | `0` | Zero-based display and practice order. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `questionSetId` | `question_sets.id` | `CASCADE` | `CASCADE` |
| `questionId` | `interview_questions.id` | `CASCADE` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (questionSetId, questionId)`.
- `INDEX (questionId)`.
- Curated rows are matched by the composite key with `ON CONFLICT ("questionSetId", "questionId") DO UPDATE` on `sortOrder`.

### `interview_sessions`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`; resolved from accessible workspaces, never accepted from the request. |
| `userId` | `uuid` | No | — | FK to `users.id`; taken from the session. |
| `applicationId` | `uuid` | Yes | — | FK to `applications.id`; only an owned, non-deleted, non-archived application may be linked. |
| `questionSetId` | `uuid` | Yes | — | FK to `question_sets.id`; `NULL` for custom-prompt sessions. |
| `title` | `varchar(255)` | No | — | User title or derived set/custom title. |
| `mode` | enum `InterviewSessionMode` | No | `TEXT` | `TEXT` or `TIMED` in Feature 10. |
| `status` | enum `InterviewSessionStatus` | No | `SCHEDULED` | User-controlled lifecycle. |
| `scheduledAt` | `timestamptz(6)` | Yes | — | Not set by Feature 10; retained for future calendar integration. |
| `startedAt` | `timestamptz(6)` | Yes | — | Set once when the user starts the session. Timed duration is derived from this value. |
| `completedAt` | `timestamptz(6)` | Yes | — | Set on completion; cleared by a later cancel from an active session. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Updated on status changes and answer saves. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |
| `applicationId` | `applications.id` | `SET NULL` | `CASCADE` |
| `questionSetId` | `question_sets.id` | `SET NULL` | `CASCADE` |
| `id` (from `interview_answers.sessionId`) | `interview_answers` | `CASCADE` | `CASCADE` |
| `id` (from `interview_feedback.sessionId`) | `interview_feedback` | `CASCADE` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (applicationId)`, `INDEX (questionSetId)`, `INDEX (status)`.
- Every list and mutation filters on `userId` plus accessible `tenantId` values.

### `interview_answers`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `sessionId` | `uuid` | No | — | FK to `interview_sessions.id`. |
| `questionId` | `uuid` | Yes | — | FK to `interview_questions.id`; `NULL` for custom prompts. |
| `prompt` | `text` | No | — | Snapshot of the question text at session creation. |
| `answer` | `text` | No | `""` | Readable STAR text rendered from `selfRating`; empty until saved. |
| `selfRating` | `jsonb` | Yes | — | Versioned STAR envelope, written only with an explicit save. |
| `timeSpentSec` | `integer` | No | `0` | Elapsed seconds captured with the explicit save. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time; staggered by one second per question to preserve order. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Updated on save. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `sessionId` | `interview_sessions.id` | `CASCADE` | `CASCADE` |
| `questionId` | `interview_questions.id` | `SET NULL` | `CASCADE` |
| `id` (from `interview_feedback.answerId`) | `interview_feedback` | `CASCADE` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (sessionId)`, `INDEX (questionId)`.
- Raw check `interview_answers_time_spent_chk CHECK ("timeSpentSec" >= 0)` from `prisma/additional-constraints.sql`.
- `selfRating` envelope: `{ "schemaVersion": "1", "star": { "situation", "task", "action", "result", "reflection" }, "savedAt": ISO }`. Unparseable envelopes render as no STAR data; `answer` remains the readable source of truth.

### `interview_feedback`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `answerId` | `uuid` | Yes | — | FK to `interview_answers.id`; set for Feature 10 self-assessments. |
| `sessionId` | `uuid` | Yes | — | FK to `interview_sessions.id`. |
| `source` | enum `InterviewFeedbackSource` | No | `SELF` | Feature 10 writes `SELF` only. |
| `rubric` | `jsonb` | No | — | Versioned four-dimension rubric; see invariant below. |
| `overallScore` | `decimal(6,2)` | Yes | — | Arithmetic mean of the four ratings, rounded to two decimals. |
| `strengths` | `jsonb` | Yes | — | Unused by Feature 10. |
| `improvements` | `jsonb` | Yes | — | Unused by Feature 10. |
| `aiArtifactId` | `uuid` | Yes | — | FK to `ai_artifacts.id`; unused by Feature 10. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `answerId` | `interview_answers.id` | `CASCADE` | `CASCADE` |
| `sessionId` | `interview_sessions.id` | `CASCADE` | `CASCADE` |
| `aiArtifactId` | `ai_artifacts.id` | `SET NULL` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (answerId)`, `INDEX (sessionId)`, `INDEX (aiArtifactId)`, `INDEX (source)`.
- Raw check `interview_feedback_target_chk CHECK ("answerId" IS NOT NULL OR "sessionId" IS NOT NULL)` from `prisma/additional-constraints.sql`.
- `rubric` envelope: `{ "schemaVersion": "1", "criteria": [clarity, relevance, evidence, confidence], "overallScore": number, "formula": "Average of four 1-5 ratings", "notes"?: string }`. Each criterion carries `key`, `label`, integer `rating` from 1 to 5, and `maxRating: 5`.
- A new `SELF` assessment deletes prior `SELF` rows for the answer and inserts one row in the same transaction. No `AI` feedback is generated.

### Curated seed and transaction boundaries

Three curated sets and twelve curated questions are inserted with fixed UUIDs in `prisma/additional-constraints.sql` using `ON CONFLICT ("id") DO UPDATE`, with set items keyed by `(questionSetId, questionId)`. The runtime service applies the same upserts idempotently on first use so a fresh database works even if the raw SQL file was not reapplied. All curated rows keep `tenantId` and `userId` null with `isPublic: true` and `isCustom: false`.

1. **Create session:** resolve workspace and optional application → create one `interview_sessions` row with one `interview_answers` row per selected question in a single nested Prisma create. Status is `SCHEDULED`.
2. **Start session:** one `status = IN_PROGRESS` and `startedAt = now()` update; already-started or closed sessions return `409`.
3. **Save STAR answer:** one `interview_answers` update writing `answer`, versioned `selfRating`, and `timeSpentSec`; requires `IN_PROGRESS`.
4. **Save self-assessment:** delete prior `SELF` rows for the answer, then create one `SELF` `interview_feedback` row with the rubric and score in one `prisma.$transaction`.
5. **Complete or cancel:** one status update, with `completedAt` set on completion; closed sessions reject further writes.

Timed duration is `180 seconds × number of questions`, derived from `startedAt` in the UI. There is no duration column and no timer-driven database write. No interview request writes outside the user's accessible tenant and user scope.

## Feature 11 scope and write behaviour

Feature 11 reuses the existing DSA tables and the shared `revision_schedules` table in `prisma/schema.prisma`. It adds no tables, columns, enums, or migration. Curated topics are global/public rows written by an idempotent seed; every problem, attempt, topic link, and revision is scoped to the session user and to a workspace the user can access.

| Table | Read | Write | Feature 11 purpose |
|---|---|---|---|
| `tenants` | Yes | No | Workspace scope and access check. |
| `users` | Yes | No | Owner scope and session user. |
| `dsa_topics` | Yes | Yes (curated seed only) | Global catalogue of twelve curated topics. |
| `dsa_problems` | Yes | Yes | User-owned problem metadata, solve state, pattern, and versioned notes/hints. |
| `dsa_attempts` | Yes | Yes | Canonical solved-date record for solved or mastered problems. |
| `dsa_problem_topics` | Yes | Yes | Association between a user problem and curated topics. |
| `revision_schedules` | Yes | Yes (`DSA_PROBLEM` only) | User-set next review dates and their completion state. |
| `dsa_problem_sets` | No | No | Reserved for P2 company/role problem sets; unused by Feature 11. |
| `dsa_problem_set_items` | No | No | Reserved for P2 company/role problem sets; unused by Feature 11. |

### Enums used

| Enum | Values | Feature 11 behaviour |
|---|---|---|
| `DsaPlatform` | `LEETCODE`, `CODECHEF`, `GEEKSFORGEEKS`, `HACKERRANK`, `CODEFORCES`, `OTHER` | User-selected practice platform; default `LEETCODE`. |
| `DsaDifficulty` | `EASY`, `MEDIUM`, `HARD` | User-entered difficulty; default `EASY`. |
| `DsaStatus` | `NOT_STARTED`, `ATTEMPTED`, `SOLVED`, `REVISIT`, `MASTERED` | Five explicit user-entered solve states. `SOLVED` and `MASTERED` require a user-entered date. |
| `DsaAttemptOutcome` | `FAILED`, `PARTIAL`, `SOLVED`, `SKIPPED` | Feature 11 writes only `SOLVED`; the row is the canonical date-solved record. Other outcomes are unused. |
| `RevisionTargetType` | `DSA_PROBLEM`, `INTERVIEW_ANSWER`, `ROADMAP_TASK`, `NOTE` | Feature 11 reads and writes only `DSA_PROBLEM` rows. |
| `RevisionStatus` | `SCHEDULED`, `DUE`, `COMPLETED`, `SKIPPED` | New dates are `SCHEDULED` or `DUE`; the user can complete or skip them. |

### `dsa_topics`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. Curated rows use fixed UUIDs `c0000001-...` through `c0000012-...`. |
| `key` | `varchar(100)` | No | — | Stable unique key such as `dynamic-programming`. |
| `name` | `varchar(255)` | No | — | Display name such as `Dynamic programming`. |
| `parentTopicId` | `uuid` | Yes | — | Optional self-reference for future subtopics; `NULL` for all curated rows. |
| `description` | `text` | Yes | — | Short catalogue description. |
| `sortOrder` | `integer` | No | `0` | Stable display order. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Refreshed by the idempotent seed. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `parentTopicId` | `dsa_topics.id` | `SET NULL` | `CASCADE` |
| `id` (from `dsa_problem_topics.topicId`) | `dsa_problem_topics` | `CASCADE` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `UNIQUE (key)`.
- `INDEX (parentTopicId)`, `INDEX (sortOrder)`.
- Curated rows are matched by fixed ID with `ON CONFLICT ("id") DO UPDATE` in `prisma/additional-constraints.sql`; the runtime service applies the same upserts idempotently on first use.
- Curated rows have no tenant or user owner.

### `dsa_problems`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`; resolved from accessible workspaces, never accepted from the request. |
| `userId` | `uuid` | No | — | FK to `users.id`; taken from the session. |
| `title` | `varchar(255)` | No | — | User-entered problem title. |
| `platform` | enum `DsaPlatform` | No | `LEETCODE` | User-selected platform. |
| `externalId` | `varchar(100)` | Yes | — | Optional platform-specific question ID or slug; unique per user and platform when present. |
| `url` | `varchar(2048)` | Yes | — | Optional public problem URL; stored as `NULL` when the form sends an empty string. |
| `difficulty` | enum `DsaDifficulty` | No | `EASY` | User-entered difficulty. |
| `status` | enum `DsaStatus` | No | `NOT_STARTED` | User-entered solve state; never inferred by the system. |
| `pattern` | `varchar(255)` | Yes | — | Optional free-text primary pattern. |
| `notes` | `text` | Yes | — | Versioned JSON envelope: `{ "schemaVersion": "1", "notes": string, "hint": string, "savedAt"?: ISO }`. Private to the owning workspace. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Updated on every explicit save or status change. |
| `deletedAt` | `timestamptz(6)` | Yes | — | Soft-delete marker; deleted problems are excluded from all reads. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |
| `id` (from `dsa_attempts.problemId`) | `dsa_attempts` | `CASCADE` | `CASCADE` |
| `id` (from `dsa_problem_topics.problemId`) | `dsa_problem_topics` | `CASCADE` | `CASCADE` |
| `id` (from `dsa_problem_set_items.problemId`) | `dsa_problem_set_items` | `CASCADE` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `UNIQUE (userId, platform, externalId)`; PostgreSQL permits multiple `NULL` `externalId` values.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (platform)`, `INDEX (difficulty)`, `INDEX (status)`, `INDEX (pattern)`.
- Raw check `dsa_problems_external_id_chk CHECK ("externalId" IS NULL OR length(trim("externalId")) > 0)` from `prisma/additional-constraints.sql`.
- Raw trigram index `dsa_problems_title_trgm_idx ON "dsa_problems" USING gin (lower("title") gin_trgm_ops)` from `prisma/additional-constraints.sql`.
- Every list and mutation filters on `userId`, accessible `tenantId` values, and `deletedAt IS NULL`.
- A duplicate non-null `platform + externalId` for the same user is translated to `409 CONFLICT`.

### `dsa_attempts`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `problemId` | `uuid` | No | — | FK to `dsa_problems.id`. |
| `userId` | `uuid` | No | — | FK to `users.id`; taken from the session. |
| `occurredAt` | `timestamptz(6)` | No | `now()` | Canonical date solved at `00:00:00.000Z` on the user-entered calendar date. |
| `outcome` | enum `DsaAttemptOutcome` | No | — | Feature 11 writes only `SOLVED`. |
| `timeSpentSec` | `integer` | No | `0` | Unused by Feature 11; retained for future attempt timing. |
| `notes` | `text` | Yes | — | Set to `Canonical solved-date record maintained by CareerOS.` for the Feature 11 row. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `problemId` | `dsa_problems.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (problemId)`, `INDEX (userId)`, `INDEX (outcome)`, `INDEX (occurredAt)`.
- Raw check `dsa_attempts_time_spent_chk CHECK ("timeSpentSec" >= 0)` from `prisma/additional-constraints.sql`.
- Service invariant: before writing a canonical `SOLVED` row, the service deletes prior `SOLVED` rows for the problem in the same transaction, leaving at most one. Changing the problem to a non-solved state deletes the canonical row.

### `dsa_problem_topics`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `problemId` | `uuid` | No | — | Composite primary key part; FK to `dsa_problems.id`. |
| `topicId` | `uuid` | No | — | Composite primary key part; FK to `dsa_topics.id`. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `problemId` | `dsa_problems.id` | `CASCADE` | `CASCADE` |
| `topicId` | `dsa_topics.id` | `CASCADE` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (problemId, topicId)`.
- `INDEX (topicId)`.
- Every save replaces the problem's links inside one transaction; duplicate requested topic IDs are ignored before insert.

### `revision_schedules`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`; resolved from the owning problem's workspace. |
| `userId` | `uuid` | No | — | FK to `users.id`; taken from the session. |
| `targetType` | enum `RevisionTargetType` | No | — | Feature 11 writes and queries only `DSA_PROBLEM`. |
| `targetId` | `uuid` | No | — | DSA problem UUID; no database FK because the table is shared with other target types. |
| `dueAt` | `date` | No | — | User-entered review date; may be in the past, today, or the future. |
| `intervalDays` | `integer` | No | `1` | Days from today to `dueAt`, recomputed on save/reschedule and clamped to a minimum of 1. |
| `status` | enum `RevisionStatus` | No | `SCHEDULED` | Set to `DUE` when `dueAt` is before today, otherwise `SCHEDULED`. |
| `completedAt` | `timestamptz(6)` | Yes | — | Set when the user completes a revision; cleared when skipped or rescheduled. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Updated on status or date changes. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (targetType, targetId)`, `INDEX (dueAt)`, `INDEX (status)`.
- Raw check `revision_schedules_interval_chk CHECK ("intervalDays" > 0)` from `prisma/additional-constraints.sql`.
- Service invariant: at most one active (`SCHEDULED` or `DUE`) DSA revision per problem. A new save updates the earliest active row or creates one; clearing the next review date or soft-deleting the problem removes active DSA rows in the same transaction.
- Due views use `status IN (SCHEDULED, DUE)` and `dueAt < tomorrow`, so today and overdue dates surface together.

### Curated seed and transaction boundaries

Twelve curated topics are inserted with fixed UUIDs in `prisma/additional-constraints.sql` using `ON CONFLICT ("id") DO UPDATE`, and the runtime service applies the same upserts idempotently on first use so a fresh database works even if the raw SQL file was not reapplied. All curated topic rows are global, with no tenant or user owner.

1. **Create problem:** resolve the personal workspace, validate curated topic IDs, then create the problem, topic links, canonical solved-date attempt, and active revision in one `prisma.$transaction`.
2. **Explicit save:** replace topic links, replace or remove the canonical `SOLVED` attempt, and create/update/clear the active revision atomically after an ownership check.
3. **Save solve state:** update `status` and the canonical `SOLVED` attempt only; notes, topics, and revision dates are not touched.
4. **Delete problem:** set `deletedAt` and delete active DSA revision rows in one transaction. Attempts and topic links remain for referential history but are hidden by soft-delete filtering.
5. **Revision action:** complete, skip, or reschedule a single owned `DSA_PROBLEM` row; `completedAt` and status are updated explicitly, and no other revision target type is accepted.

Topic progress is computed from the user's non-deleted problems and curated topic tags only. It counts `SOLVED` and `MASTERED` as solved, preserves counts for every state, and never infers a solve from a URL, visit, attempt, or generated text.

---

## Feature 12 scope and write behaviour

Feature 12 uses the existing roadmap catalogue, milestone, task, resource, user roadmap, and progress tables. It adds one migration, `prisma/migrations/20261126120000_roadmap_resource_bookmarks/migration.sql`, which gives `roadmap_resources` nullable owner and rating columns plus an `isBookmark` flag. No new table or enum is introduced. Three curated public roadmaps, nine milestones, twenty-seven tasks, and twenty-seven curated resources are upserted at runtime with fixed UUIDs. Custom roadmaps, adaptive suggestions, task links, certification, interview guarantees, and job offers are out of scope.

| Table | Read | Write | Feature 12 purpose |
|---|---|---|---|
| `roadmaps` | Yes | Yes | Curated public catalogue; runtime idempotent upsert. |
| `roadmap_milestones` | Yes | Yes | Ordered stages and outcomes for one roadmap. |
| `roadmap_tasks` | Yes | Yes | Ordered learning, practice, project, assessment, and milestone tasks. |
| `roadmap_resources` | Yes | Yes | Curated public resources and private user bookmarks. |
| `roadmap_task_dependencies` | No | No | Existing task-link table documented for completeness; unused by P0. |
| `user_roadmaps` | Yes | Yes | User's explicit roadmap state and start/completion timestamps. |
| `user_milestone_progress` | Yes | Yes | User's explicit milestone state, note, and timestamps. |
| `user_task_progress` | Yes | Yes | User's explicit task state, note, and timestamps; sole progress source. |

Access checks use `getAccessibleWorkspaces(userId)`: a tenant must be active, non-deleted, and have an `ACTIVE` membership for the session user. Curated catalogue rows are global; every progress and bookmark row is filtered by `userId` and accessible `tenantId`. No completion is inferred from a resource URL, a visit, generated text, elapsed time, or bookmark rating.

### Enums used

| PostgreSQL enum | Values | Feature 12 use |
|---|---|---|
| `RoadmapSource` | `CURATED`, `USER_CUSTOM`, `AI_SUGGESTED`, `INSTITUTIONAL` | Writes only `CURATED`. |
| `UserRoadmapStatus` | `NOT_STARTED`, `ACTIVE`, `PAUSED`, `COMPLETED`, `ARCHIVED` | Explicit roadmap status. |
| `RoadmapTaskType` | `LEARNING`, `PRACTICE`, `PROJECT`, `ASSESSMENT`, `MILESTONE` | Curated task classification. |
| `ResourceType` | `ARTICLE`, `VIDEO`, `COURSE`, `DOCUMENTATION`, `BOOK`, `TOOL`, `REPOSITORY`, `OTHER` | Curated and bookmark resource classification. |
| `TaskStatus` | `NOT_STARTED`, `IN_PROGRESS`, `BLOCKED`, `COMPLETED`, `SKIPPED` | Explicit milestone and task status. |

### `roadmaps`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. Curated rows use fixed UUIDs. |
| `tenantId` | `uuid` | Yes | — | Null for global curated rows. |
| `userId` | `uuid` | Yes | — | Null for global curated rows. |
| `roleName` | `varchar(255)` | No | — | Stable role label used by the role filter. |
| `description` | `text` | Yes | — | Curated roadmap summary. |
| `source` | enum `RoadmapSource` | No | `CURATED` | Feature 12 writes only `CURATED`. |
| `isCustom` | `boolean` | No | `false` | Feature 12 writes only `false`. |
| `isPublic` | `boolean` | No | `false` | Feature 12 reads and writes only `true`. |
| `isActive` | `boolean` | No | `true` | Inactive roadmaps are hidden. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `SET NULL` | `CASCADE` |
| `userId` | `users.id` | `SET NULL` | `CASCADE` |

Inverse relations: `milestones RoadmapMilestone[]`, `userRoadmaps UserRoadmap[]`, plus tenant/user inverse collections. Deleting a curated roadmap would set its owner fields to null; Feature 12 never deletes catalogue rows.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (roleName)`, `INDEX (isPublic)`, `INDEX (isActive)`.
- No feature-specific raw check constraint.
- Service invariant: only the three fixed curated UUIDs with `isPublic = true` and `isActive = true` are returned; the runtime upsert refreshes `roleName`, `description`, `source`, `isCustom`, `isPublic`, and `isActive` without changing user progress.

### `roadmap_milestones`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. Curated rows use fixed UUIDs. |
| `roadmapId` | `uuid` | No | — | FK to `roadmaps.id`. |
| `title` | `varchar(255)` | No | — | Stage title. |
| `description` | `text` | Yes | — | Includes the stage outcomes. |
| `sortOrder` | `int` | No | `0` | Ascending display order. |
| `estimatedDays` | `int` | Yes | — | Advisory duration; not a schedule or guarantee. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `roadmapId` | `roadmaps.id` | `CASCADE` | `CASCADE` |

Inverse relations: `tasks RoadmapTask[]`, `userProgress UserMilestoneProgress[]`.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (roadmapId)`, `INDEX (sortOrder)`.
- Raw check `roadmap_milestones_estimated_days_chk CHECK ("estimatedDays" IS NULL OR "estimatedDays" > 0)` from `prisma/additional-constraints.sql`.
- Milestone membership is validated against the roadmap ID before any status write.

### `roadmap_tasks`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. Curated rows use fixed UUIDs. |
| `milestoneId` | `uuid` | No | — | FK to `roadmap_milestones.id`. |
| `title` | `varchar(255)` | No | — | Task title. |
| `description` | `text` | Yes | — | Short task instruction. |
| `type` | enum `RoadmapTaskType` | No | `LEARNING` | Curated task classification. |
| `sortOrder` | `int` | No | `0` | Ascending display order within the milestone. |
| `estimatedMinutes` | `int` | Yes | — | Advisory effort hint. |
| `isRequired` | `boolean` | No | `true` | Display label only; all curated tasks are required. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `milestoneId` | `roadmap_milestones.id` | `CASCADE` | `CASCADE` |

Inverse relations: `resources RoadmapResource[]`, `dependencyLinks RoadmapTaskDependency[]` via `TaskDependsOn`, `dependentLinks RoadmapTaskDependency[]` via `TaskDependencySource`, `userProgress UserTaskProgress[]`.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (milestoneId)`, `INDEX (type)`, `INDEX (sortOrder)`.
- Raw check `roadmap_tasks_estimated_minutes_chk CHECK ("estimatedMinutes" IS NULL OR "estimatedMinutes" > 0)` from `prisma/additional-constraints.sql`.
- Task membership is validated through `milestone.roadmapId` before a progress write or bookmark operation.

### `roadmap_resources`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. Curated rows use fixed UUIDs; bookmark rows use generated UUIDs. |
| `taskId` | `uuid` | No | — | FK to `roadmap_tasks.id`. |
| `tenantId` | `uuid` | Yes | — | Null for curated rows; required for bookmarks. Added by Feature 12 migration. |
| `userId` | `uuid` | Yes | — | Null for curated rows; required for bookmarks. Added by Feature 12 migration. |
| `title` | `varchar(255)` | No | — | Resource or bookmark title. |
| `url` | `varchar(2048)` | No | — | External URL; visiting it never changes task status. |
| `type` | enum `ResourceType` | No | `OTHER` | Resource classification. |
| `description` | `text` | Yes | — | Curated description; null for bookmarks. |
| `rating` | `integer` | Yes | — | User's 1–5 rating for bookmarks; null for curated rows. Added by Feature 12 migration. |
| `sortOrder` | `int` | No | `0` | Curated display order; `0` for bookmarks, which sort after curated rows. |
| `isPremium` | `boolean` | No | `false` | Unused by P0. |
| `isBookmark` | `boolean` | No | `false` | False for curated rows, true for private bookmarks. Added by Feature 12 migration. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `taskId` | `roadmap_tasks.id` | `CASCADE` | `CASCADE` |
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |

Inverse relations: `resources` on `RoadmapTask`, `RoadmapResource[]` collections on `Tenant` and `User`. Deleting the task, tenant, or user removes the resource row. Curated rows deliberately have no tenant/user owner.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (taskId)`, `INDEX (type)`, `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (isBookmark)`.
- `roadmap_resources_tenant_fkey` and `roadmap_resources_user_fkey` from the Feature 12 migration use `ON DELETE CASCADE ON UPDATE CASCADE`.
- Raw check `roadmap_resources_rating_chk CHECK ("rating" IS NULL OR ("rating" >= 1 AND "rating" <= 5))` from the Feature 12 migration.
- Raw check `roadmap_resources_bookmark_owner_chk CHECK (NOT "isBookmark" OR ("tenantId" IS NOT NULL AND "userId" IS NOT NULL AND "rating" IS NOT NULL))` from the Feature 12 migration.
- Service invariant: duplicate bookmark URLs are rejected for the same user and task before insert or update. Curated rows have `tenantId = NULL`, `userId = NULL`, `rating = NULL`, and `isBookmark = false`.

### `roadmap_task_dependencies`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `taskId` | `uuid` | No | — | Composite primary key part; FK to `roadmap_tasks.id`. |
| `dependsOnTaskId` | `uuid` | No | — | Composite primary key part; FK to `roadmap_tasks.id`. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `taskId` | `roadmap_tasks.id` | `CASCADE` | `CASCADE` |
| `dependsOnTaskId` | `roadmap_tasks.id` | `CASCADE` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (taskId, dependsOnTaskId)`.
- `INDEX (dependsOnTaskId)`.
- Raw check `roadmap_task_dependencies_no_self_chk CHECK ("taskId" <> "dependsOnTaskId")` from `prisma/additional-constraints.sql`.
- Feature 12 P0 does not read or write this table; task links remain out of scope.

### `user_roadmaps`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`; selected accessible workspace. |
| `userId` | `uuid` | No | — | FK to `users.id`; session user. |
| `roadmapId` | `uuid` | No | — | FK to `roadmaps.id`. |
| `status` | enum `UserRoadmapStatus` | No | `NOT_STARTED` | Explicit roadmap status. |
| `startedAt` | `timestamptz(6)` | Yes | — | Set once when status becomes `ACTIVE` or `COMPLETED`; cleared for `NOT_STARTED`. |
| `completedAt` | `timestamptz(6)` | Yes | — | Set when status becomes `COMPLETED`; cleared for `ACTIVE` or `NOT_STARTED`. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |
| `roadmapId` | `roadmaps.id` | `RESTRICT` | `CASCADE` |

Inverse relations: `taskProgress UserTaskProgress[]`, `milestoneProgress UserMilestoneProgress[]`.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `UNIQUE (userId, roadmapId)` from `@@unique`.
- `INDEX (tenantId)`, `INDEX (status)`.
- The service resolves the workspace from accessible tenants and never accepts `tenantId` or `userId` from a request body.
- A milestone/task progress save on a roadmap with no row creates this row with `ACTIVE`; an explicit roadmap status save creates it with the requested status. `PAUSED` and `ARCHIVED` preserve existing timestamps.

### `user_milestone_progress`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `userId` | `uuid` | No | — | FK to `users.id`; session user. |
| `userRoadmapId` | `uuid` | No | — | FK to `user_roadmaps.id`. |
| `milestoneId` | `uuid` | No | — | FK to `roadmap_milestones.id`. |
| `status` | enum `TaskStatus` | No | `NOT_STARTED` | Explicit milestone status. |
| `startedAt` | `timestamptz(6)` | Yes | — | Set once for `IN_PROGRESS` or `COMPLETED`; cleared for `NOT_STARTED`. |
| `completedAt` | `timestamptz(6)` | Yes | — | Set for `COMPLETED`; cleared otherwise. |
| `notes` | `text` | Yes | — | Trimmed private note; null when empty. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `userId` | `users.id` | `CASCADE` | `CASCADE` |
| `userRoadmapId` | `user_roadmaps.id` | `CASCADE` | `CASCADE` |
| `milestoneId` | `roadmap_milestones.id` | `CASCADE` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `UNIQUE (userRoadmapId, milestoneId)` from `@@unique`.
- `INDEX (userId)`, `INDEX (milestoneId)`.
- An omitted `notes` value preserves the saved note; an explicit empty string clears it. Notes are capped at 1000 characters by the Zod schema before write.

### `user_task_progress`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `userId` | `uuid` | No | — | FK to `users.id`; session user. |
| `userRoadmapId` | `uuid` | No | — | FK to `user_roadmaps.id`. |
| `taskId` | `uuid` | No | — | FK to `roadmap_tasks.id`. |
| `status` | enum `TaskStatus` | No | `NOT_STARTED` | Explicit task status. |
| `startedAt` | `timestamptz(6)` | Yes | — | Set once for `IN_PROGRESS` or `COMPLETED`; cleared for `NOT_STARTED`. |
| `completedAt` | `timestamptz(6)` | Yes | — | Set for `COMPLETED`; cleared otherwise. |
| `notes` | `text` | Yes | — | Trimmed private note; null when empty. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `userId` | `users.id` | `CASCADE` | `CASCADE` |
| `userRoadmapId` | `user_roadmaps.id` | `CASCADE` | `CASCADE` |
| `taskId` | `roadmap_tasks.id` | `CASCADE` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `UNIQUE (userRoadmapId, taskId)` from `@@unique`.
- `INDEX (userId)`, `INDEX (taskId)`, `INDEX (status)`.
- This is the only source for roadmap progress counts and the dashboard `completedRoadmapTasks` metric. Curated resources, private bookmarks, links, visits, generated text, and elapsed time never create or update a row.
- An omitted `notes` value preserves the saved note; an explicit empty string clears it. `BLOCKED` and `SKIPPED` preserve `startedAt` but clear `completedAt`.

### Curated seed and transaction boundaries

Three catalogues are upserted idempotently from `src/features/roadmap/constants.ts` on first use:

| Entity | Count | Fixed UUID pattern |
|---|---:|---|
| Roadmaps | 3 | `d1000000-0000-4000-8000-00000000000{1..3}` |
| Milestones | 9 | `d2000000-0000-4000-8000-00000000000{1..9}` |
| Tasks | 27 | `d3000000-0000-4000-8000-0000000000{01..27}` |
| Curated resources | 27 | `d4000000-0000-4000-8000-0000000000{01..27}` |

The runtime upsert refreshes catalogue content only. It never changes `user_roadmaps`, progress rows, or bookmarks.

1. **Read list/detail:** ensure the curated rows exist, resolve accessible tenants, fetch only public active curated IDs, then compute counts from the session user's `user_task_progress` rows joined through accessible `user_roadmaps`.
2. **Roadmap status:** upsert one `user_roadmaps` row and set only its status/timestamps. No milestone or task row is touched.
3. **Milestone/task progress:** validate the target belongs to the requested roadmap, ensure the user roadmap row exists inside a transaction, then upsert one progress row with the explicit status, trimmed note, and derived timestamps.
4. **Bookmark write:** validate the task and curated roadmap, reject duplicate URLs for that user and task, and write `tenantId`/`userId` only from the server session. Update and delete require ownership plus task membership on that roadmap.
5. **Dashboard metric:** count `user_task_progress` rows with `status = COMPLETED` for the user in accessible workspaces. Roadmap readiness language is never certification, interview certainty, or a job offer.

---

## Feature 13 — Notes (P0)

Feature 13 implements private Markdown notes with flat folders, reusable workspace tags, and links to career records. It adds **no migration**: the `NoteFolder`, `Note`, `NoteTag`, `NoteLink`, and `Tag` tables already exist in `prisma/schema.prisma`. Full-text search, note templates, version history, and attachments are out of scope.

### Feature 13 scope and write behaviour

| Table | Read | Write | Feature 13 purpose |
|---|---|---|---|
| `tenants` | Yes | No | Workspace scope and access check. |
| `users` | Yes | No | Owner scope and session user. |
| `note_folders` | Yes | Yes | Flat private folders; P0 never writes `parentFolderId`. |
| `notes` | Yes | Yes | Private note body, Markdown JSON, pin/archive state, soft delete. |
| `note_tags` | Yes | Yes | Join rows between notes and workspace tags. |
| `tags` | Yes | Yes | Find-or-create workspace tags from note tag names. |
| `note_links` | Yes | Yes | Polymorphic links to supported career records. |
| `applications` | Yes | No | Validates and labels `APPLICATION` link targets. |
| `companies` | Yes | No | Supplies company name for application link labels. |
| `resume_versions` | Yes | No | Validates and labels `RESUME_VERSION` link targets. |
| `resumes` | Yes | No | Owner check and resume name for version link labels. |
| `roadmap_tasks` | Yes | No | Validates and labels `ROADMAP_TASK` link targets. |
| `roadmap_milestones` | Yes | No | Resolves the roadmap ID for a task link. |
| `dsa_problems` | Yes | No | Validates and labels `DSA_PROBLEM` link targets. |
| `interview_sessions` | Yes | No | Validates and labels `INTERVIEW_SESSION` link targets. |

Every write resolves accessible tenants from the session user's active memberships. `tenantId` and `userId` are never accepted from a request body. Note deletion sets `deletedAt`; folder deletion is a hard delete, and the database sets `notes.folderId` to `NULL` for affected notes.

### Enum used

| PostgreSQL enum | Values | Feature 13 usage |
|---|---|---|
| `NoteTargetType` | `APPLICATION`, `RESUME_VERSION`, `AI_ARTIFACT`, `INTERVIEW_SESSION`, `DSA_PROBLEM`, `ROADMAP_TASK`, `CALENDAR_EVENT` | P0 allows `APPLICATION`, `RESUME_VERSION`, `ROADMAP_TASK`, `DSA_PROBLEM`, and `INTERVIEW_SESSION`. `AI_ARTIFACT` and `CALENDAR_EVENT` remain in the enum but are not exposed by P0. |

### `note_folders`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`; server-resolved workspace. |
| `userId` | `uuid` | No | — | FK to `users.id`; session user. |
| `name` | `varchar(255)` | No | — | Trimmed folder name, 1–255 characters. |
| `parentFolderId` | `uuid` | Yes | — | Self FK for nested folders; P0 always writes `NULL`. |
| `color` | `varchar(20)` | Yes | — | Optional colour; P0 does not expose it. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |
| `parentFolderId` | `note_folders.id` | `SET NULL` | `CASCADE` |

Inverse relations: `parent`, `children NoteFolder[]`, `notes Note[]`.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `UNIQUE (userId, parentFolderId, name)` from `@@unique`. P0 creates and renames only top-level folders and checks the same `parentFolderId = NULL` scope before writing.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (parentFolderId)`.
- Deleting a folder detaches its notes; it does not delete notes.

### `notes`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`; server-resolved workspace. |
| `userId` | `uuid` | No | — | FK to `users.id`; session user. |
| `folderId` | `uuid` | Yes | — | FK to `note_folders.id`; `NULL` means unfiled. |
| `title` | `varchar(255)` | No | — | Trimmed title, 1–255 characters. |
| `content` | `text` | No | — | Original Markdown text, 1–20,000 characters. |
| `contentJson` | `jsonb` | Yes | — | Parsed Markdown block/token envelope generated by the app for preview/excerpt use. |
| `isPinned` | `boolean` | No | `false` | Explicit pin state. |
| `archived` | `boolean` | No | `false` | Explicit archive state. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |
| `deletedAt` | `timestamptz(6)` | Yes | — | Soft-delete marker; list/read queries require `NULL`. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |
| `folderId` | `note_folders.id` | `SET NULL` | `CASCADE` |

Inverse relations: `tenant`, `user`, `folder`, `tags NoteTag[]`, `links NoteLink[]`.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (folderId)`, `INDEX (isPinned)`, `INDEX (archived)`, `INDEX (updatedAt)`.
- List queries scope by `userId`, accessible `tenantId`, `deletedAt IS NULL`, and explicit view/folder/tag/title filters.
- Writes cap title at 255 characters and content at 20,000 characters in Zod before touching the database. `contentJson` is regenerated from the submitted Markdown on every create/update; it is never accepted from a request body.
- Pin and archive are separate explicit state writes. Pinning never unarchives a note; archive views can contain pinned notes.

### `note_tags`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `noteId` | `uuid` | No | — | Primary key part; FK to `notes.id`. |
| `tagId` | `uuid` | No | — | Primary key part; FK to `tags.id`. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `noteId` | `notes.id` | `CASCADE` | `CASCADE` |
| `tagId` | `tags.id` | `CASCADE` | `CASCADE` |

Inverse relations: `note`, `tag`.

#### Indexes and constraints

- `PRIMARY KEY (noteId, tagId)` from `@@id`.
- `INDEX (tagId)`.
- On note update, the service deletes the note's existing join rows and recreates them from the deduplicated submitted tag names in one transaction. Soft-deleting a note leaves its join rows, but list/read queries exclude the note.

### `tags`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`; server-resolved workspace. |
| `name` | `varchar(100)` | No | — | Trimmed tag name, 1–100 characters. |
| `color` | `varchar(20)` | Yes | — | Optional colour; P0 does not expose it. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |

Inverse relations: `tenant`, `applicationTags ApplicationTag[]`, `noteTags NoteTag[]`.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `UNIQUE (tenantId, name)` from `@@unique`; the note service uses this key for idempotent find-or-create tag upserts.
- `INDEX (name)`.
- Tag rows are workspace-scoped and shared with application tags. P0 never renames or deletes a tag from the Notes UI.

### `note_links`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `noteId` | `uuid` | No | — | FK to `notes.id`; owning note. |
| `targetType` | enum `NoteTargetType` | No | — | Supported P0 target type. |
| `targetId` | `uuid` | No | — | Target record ID; validated in app against the selected type. |
| `label` | `varchar(255)` | Yes | — | Optional custom label; empty input is stored as `NULL`. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `noteId` | `notes.id` | `CASCADE` | `CASCADE` |

Inverse relation: `note`. There is no polymorphic SQL foreign key from `targetId`; the service checks ownership and existence before every insert.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (noteId)`, `INDEX (targetType, targetId)`.
- Duplicate `(noteId, targetType, targetId)` rows are rejected in the service with `409 CONFLICT` before insert; there is no database unique constraint for this polymorphic tuple.
- Links never mutate the target record. If the target is later deleted or becomes inaccessible, the link remains and its UI label falls back to “Linked record unavailable”.

### Link target validation

| `targetType` | Table(s) checked | Ownership/scope rule | Link label |
|---|---|---|---|
| `APPLICATION` | `applications`, `companies` | `applications.userId = session user`, accessible tenant, `deletedAt IS NULL` | `Company — role title` |
| `RESUME_VERSION` | `resume_versions`, `resumes` | Parent `resumes.userId = session user`, accessible tenant, `deletedAt IS NULL` | `Resume name · vN · optional label` |
| `ROADMAP_TASK` | `roadmap_tasks`, `roadmap_milestones` | Task milestone belongs to a curated, public roadmap ID | Task title; href includes the roadmap ID |
| `DSA_PROBLEM` | `dsa_problems` | `userId = session user`, accessible tenant, `deletedAt IS NULL` | Problem title |
| `INTERVIEW_SESSION` | `interview_sessions` | `userId = session user`, accessible tenant | Session title |

### Transaction boundaries

1. **Folder create/rename:** check duplicate top-level name in accessible tenants, then insert/update one `note_folders` row.
2. **Folder delete:** verify ownership, delete the folder row, and let PostgreSQL set `notes.folderId = NULL`.
3. **Note create/update:** in one transaction, resolve folder ownership, find-or-create deduplicated tags, write `notes`, and replace `note_tags` join rows for updates.
4. **Note delete:** set `deletedAt` on the owned note; tags, links, and folder membership are left intact for soft-delete semantics.
5. **Link create:** verify note ownership, verify target visibility for the selected type, reject duplicate links, then insert one `note_links` row.
6. **Link delete:** verify the link belongs to an owned, non-deleted note, then delete the link row.

---

## Feature 14: Calendar and Reminders (P0)

Feature 14 adds no schema objects. It reads and writes only the existing `calendar_events`, `reminders`, `applications`, `interview_sessions`, `revision_schedules`, `dsa_problems`, `notes`, `interview_answers`, and `roadmap_tasks` tables. All writes are session-user and accessible-workspace scoped. No email, push, external calendar provider, or notification-centre table is used.

### Scope and write behaviour

| Table | Read | Write | Feature 14 purpose |
|---|---|---|---|
| `applications` | Yes | No | Resolve an owned interview or follow-up target and label derived events. |
| `calendar_events` | Yes | Yes | Manual events and one derived event per application date type. |
| `reminders` | Yes | Yes | One optional `IN_APP`, `SCHEDULED` reminder per calendar event. |
| `interview_sessions` | Yes | No | Show scheduled practice interviews in the unified view. |
| `revision_schedules` | Yes | No | Show DSA, roadmap, note, and answer revisions in the unified view. |
| `dsa_problems` | Yes | No | Resolve revision titles and links. |
| `notes` | Yes | No | Resolve note revision titles and links. |
| `interview_answers` | Yes | No | Resolve answer revision titles. |
| `roadmap_tasks` | Yes | No | Resolve roadmap revision titles and links. |

### `calendar_events`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`; server-resolved workspace. |
| `userId` | `uuid` | No | — | FK to `users.id`; session user. |
| `applicationId` | `uuid` | Yes | — | FK to `applications.id`; `SET NULL` on application delete. Set only on derived events. |
| `title` | `varchar(255)` | No | — | Trimmed, at most 255 characters. |
| `description` | `text` | Yes | — | Optional trimmed description; empty input stored as `NULL`. |
| `startAt` | `timestamptz(6)` | No | — | UTC instant converted from the submitted local date/time and IANA time zone. |
| `endAt` | `timestamptz(6)` | No | — | `startAt` plus duration; derived events always use 60 minutes. |
| `allDay` | `boolean` | No | `false` | Manual events only; derived events use `false`. |
| `timezone` | `varchar(64)` | No | — | IANA time zone used to submit the event. |
| `source` | enum `CalendarEventSource` | No | `MANUAL` | `MANUAL`, `INTERVIEW`, or `FOLLOW_UP` are written by Feature 14. |
| `sourceId` | `uuid` | Yes | — | Left `NULL`; Feature 14 does not use external sync identifiers. |
| `status` | enum `CalendarEventStatus` | No | `CONFIRMED` | Manual events retain the user's choice; derived events are `CONFIRMED`. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Last explicit write. |
| `deletedAt` | `timestamptz(6)` | Yes | — | Soft delete; list queries require `NULL`. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |
| `applicationId` | `applications.id` | `SET NULL` | `CASCADE` |

Inverse relations: `tenant`, `user`, `application`, `reminders`.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (applicationId)`, `INDEX (startAt)`, `INDEX (source)`, `INDEX (status)`.
- There is **no** database unique constraint on `(applicationId, source)`. The service finds the latest non-deleted row for that pair and updates it on subsequent date writes, so one interview and one follow-up event exist per application. A deleted derived event is not reused; setting the date again creates a fresh event.
- Event deletion sets `deletedAt`; the row is kept for audit continuity and its reminders are set to `CANCELED`.

### `reminders`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`; server-resolved workspace. |
| `userId` | `uuid` | No | — | FK to `users.id`; session user. |
| `eventId` | `uuid` | Yes | — | FK to `calendar_events.id`; `SET NULL` on event hard delete. Always set by Feature 14. |
| `targetType` | enum `ReminderTargetType` | No | — | Always `CALENDAR_EVENT` for Feature 14 reminders. |
| `targetId` | `uuid` | Yes | — | Same value as `eventId` for calendar-event reminders. |
| `remindAt` | `timestamptz(6)` | No | — | `calendar_events.startAt` minus the selected offset in minutes. |
| `channel` | enum `ReminderChannel` | No | `IN_APP` | Feature 14 writes only `IN_APP`; no delivery worker exists. |
| `status` | enum `ReminderStatus` | No | `SCHEDULED` | Set to `CANCELED` when the event is deleted or the reminder timing is removed. |
| `sentAt` | `timestamptz(6)` | Yes | — | Left `NULL`; no notification delivery in P0. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Last explicit write. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |
| `eventId` | `calendar_events.id` | `SET NULL` | `CASCADE` |

Inverse relations: `tenant`, `user`, `event`.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (eventId)`, `INDEX (targetType, targetId)`, `INDEX (remindAt)`, `INDEX (status)`.
- When an event's reminder timing changes, existing `SCHEDULED` and `CANCELED` in-app rows for that event are deleted and at most one new `SCHEDULED` row is inserted. No database unique constraint enforces one reminder per event.
- No email, push, webhook, or external message is produced from these rows in Feature 14.

### Read-only sources in the unified view

| Table | Columns read | Filter |
|---|---|---|
| `interview_sessions` | `id`, `title`, `scheduledAt`, `status`, linked application/company labels | `status IN ('SCHEDULED','IN_PROGRESS')`, `scheduledAt` inside the expanded month window. |
| `revision_schedules` | `id`, `targetType`, `targetId`, `dueAt`, `status` | `status IN ('SCHEDULED','DUE')`, `dueAt` inside the expanded month window. |
| `dsa_problems` | `id`, `title` | Owned, non-deleted, IDs from DSA revisions. |
| `notes` | `id`, `title` | Owned, non-deleted, IDs from note revisions. |
| `interview_answers` | `id`, `prompt` | Parent session owned by the user, IDs from answer revisions. |
| `roadmap_tasks` | `id`, `title`, parent milestone `roadmapId` | Task has explicit user progress, IDs from roadmap revisions. |

Revision rows use the UTC calendar date of `dueAt` as their day key. Calendar events and interview sessions use the session user's IANA time zone for their day key, with a one-day expanded query window so time-zone shifts do not hide boundary events.

### Feature 14 enums

| PostgreSQL enum | Values | Use |
|---|---|---|
| `CalendarEventSource` | `MANUAL`, `APPLICATION`, `FOLLOW_UP`, `INTERVIEW`, `ROADMAP`, `DSA_REVISION`, `EXTERNAL_SYNC` | Feature 14 writes `MANUAL`, `INTERVIEW`, and `FOLLOW_UP`. |
| `CalendarEventStatus` | `CONFIRMED`, `TENTATIVE`, `CANCELED`, `COMPLETED` | Manual event state; canceled events are hidden from the calendar. |
| `ReminderTargetType` | `CALENDAR_EVENT`, `APPLICATION`, `DSA_REVISION`, `ROADMAP_TASK` | Feature 14 writes `CALENDAR_EVENT`. |
| `ReminderChannel` | `IN_APP`, `EMAIL`, `PUSH` | Feature 14 writes `IN_APP`. |
| `ReminderStatus` | `SCHEDULED`, `SENT`, `FAILED`, `CANCELED` | `SENT` and `FAILED` are never written without a delivery worker. |

### Transaction boundaries

1. **Manual event create:** resolve workspace, convert local time to UTC, insert one `calendar_events` row, then replace its in-app reminders with at most one `SCHEDULED` row.
2. **Manual event update:** verify owned `MANUAL` event, write the edited fields, then replace its reminder row. Application-derived events are rejected with `403 FORBIDDEN`.
3. **Manual event delete:** in one transaction, set `deletedAt` on the event and set its scheduled reminders to `CANCELED`.
4. **Application date set:** verify owned application, find the latest non-deleted event for `(applicationId, source)`, update or create exactly one event, then replace its reminder row.
5. **Application date remove:** verify owned application, set `deletedAt` on its derived event if present, and cancel its scheduled reminders in one transaction. Removing a date that does not exist is a no-op.
6. **Unified read:** fetch events, practice interviews, revisions, and reminders in parallel, resolve revision titles with ownership filters, filter by month and type, then sort by UTC start time.

---

## Feature 15: Analytics (P0)

Feature 15 adds no schema objects. It performs read-only aggregation from user-owned operational records. No `daily_application_metrics`, `daily_activity_metrics`, `source_effectiveness_metrics`, or `analytics_snapshots` row is written: those tables would require a separate ingestion pipeline and are not part of P0. All application queries are scoped to the session user, an accessible active tenant, `deletedAt IS NULL`, the selected optional `targetRoleId`, and the selected UTC date window.

### Scope and read behaviour

| Table | Read | Write | Feature 15 purpose |
|---|---|---|---|
| `tenants` | Yes | No | Accessible workspace check and workspace label. |
| `memberships` | Yes | No | Resolve active tenant membership. |
| `users` | Yes | No | Session owner, display time zone, and `profile` lookup. |
| `applications` | Yes | No | Applications over time, stage distribution, source effectiveness, and response rate. |
| `companies` | Yes | No | Company label for application-linked upcoming actions. |
| `target_roles` | Yes | No | Role filter options and selected-role label. |
| `target_role_skills` | Yes | No | Skills selected for the chosen target role(s). |
| `skills` | Yes | No | Stable skill ID and display name. |
| `profiles` | Yes | No | Resolve the session user's saved profile. |
| `profile_skills` | Yes | No | Explicitly saved profile skills used for skill-progress intersection. |
| `roadmaps` | Yes | No | Role label for started roadmap progress. |
| `user_roadmaps` | Yes | No | Roadmaps explicitly started by the session user. |
| `roadmap_milestones` | Yes | No | Parent roadmap for each task. |
| `roadmap_tasks` | Yes | No | Denominator for roadmap task progress. |
| `user_task_progress` | Yes | No | Sole source of `COMPLETED` task counts. |
| `interview_sessions` | Yes | No | Reused dashboard action query for upcoming interviews. |
| `calendar_events` | Yes | No | Reused dashboard action query for upcoming calendar events. |
| `revision_schedules` | Yes | No | Reused dashboard action query for upcoming revisions. |
| `dsa_problems` | Yes | No | Resolve DSA revision titles in reused actions. |
| `notes` | Yes | No | Resolve note revision titles in reused actions. |
| `interview_answers` | Yes | No | Resolve answer revision prompts in reused actions. |

No completion, response, skill match, or selection probability is inferred from a URL, a visit, generated text, elapsed time, resource rating, or a calendar entry.

### `tenants`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key; workspace scope. |
| `name` | `varchar(255)` | No | — | Workspace label. |
| `slug` | `varchar(100)` | No | — | Unique slug. |
| `type` | enum `TenantType` | No | `PERSONAL` | Preferred workspace selection uses `PERSONAL`. |
| `status` | enum `TenantStatus` | No | `ACTIVE` | Only `ACTIVE` tenants are accessible. |
| `ownerId` | `uuid` | No | — | FK to `users.id`; `RESTRICT` on delete. |
| `settings` | `jsonb` | Yes | — | Not read by Feature 15. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |
| `deletedAt` | `timestamptz(6)` | Yes | — | Only `NULL` tenants are accessible. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `ownerId` | `users.id` | `RESTRICT` | `CASCADE` |

Inverse relations include `memberships`, `applications`, `target_role`-less user-owned rows, `roadmaps`, `userRoadmaps`, and other tenant-scoped collections.

#### Indexes and constraints

- `PRIMARY KEY (id)`, `UNIQUE (slug)`.
- `INDEX (ownerId)`, `INDEX (type)`, `INDEX (status)`, `INDEX (createdAt)`.
- No Feature 15 write or raw constraint.

### `memberships`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`; `CASCADE` on delete. |
| `userId` | `uuid` | No | — | FK to `users.id`; `CASCADE` on delete. |
| `role` | enum `MembershipRole` | No | `MEMBER` | Not used for analytics filtering. |
| `status` | enum `MembershipStatus` | No | `ACTIVE` | Only `ACTIVE` memberships grant access. |
| `invitedByUserId` | `uuid` | Yes | — | FK to `users.id`; `SET NULL` on delete. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |
| `invitedByUserId` | `users.id` | `SET NULL` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (id)`, `UNIQUE (tenantId, userId)`.
- `INDEX (userId)`, `INDEX (role)`, `INDEX (status)`.
- No Feature 15 write or raw constraint.

### `users`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key and owner scope. |
| `name` | `varchar(120)` | No | `""` | Display name. |
| `email` | `varchar(320)` | No | — | Unique sign-in email. |
| `emailVerified` | `boolean` | No | `false` | Not read by Feature 15. |
| `image` | `text` | Yes | — | Not read by Feature 15. |
| `platformRole` | enum `PlatformRole` | No | `USER` | Not read by Feature 15. |
| `status` | enum `UserStatus` | No | `PENDING_VERIFICATION` | Not read by Feature 15. |
| `locale` | `varchar(10)` | No | `"en"` | Not read by Feature 15. |
| `timezone` | `varchar(64)` | No | `"UTC"` | Formats upcoming-action labels. |
| `onboardingCompletedAt` | `timestamptz(6)` | Yes | — | Not read by Feature 15. |
| `lastLoginAt` | `timestamptz(6)` | Yes | — | Not read by Feature 15. |
| `deletedAt` | `timestamptz(6)` | Yes | — | Session guard enforces an active user. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

#### Relations and cascade rules

`users` owns analytic source rows through `applications`, `targetRoles`, `profile`, `userRoadmaps`, `userTaskProgress`, `interviewSessions`, `revisionSchedules`, `notes`, and `calendarEvents`; each child FK cascades on user delete as detailed in the child sections.

#### Indexes and constraints

- `PRIMARY KEY (id)`, `UNIQUE (email)`.
- `INDEX (platformRole)`, `INDEX (status)`, `INDEX (createdAt)`.
- No Feature 15 write.

### `applications`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`; `CASCADE` on delete. |
| `userId` | `uuid` | No | — | FK to `users.id`; `CASCADE` on delete. |
| `companyId` | `uuid` | No | — | FK to `companies.id`; `RESTRICT` on delete. |
| `targetRoleId` | `uuid` | Yes | — | FK to `target_roles.id`; `SET NULL` on delete; role filter column. |
| `title` | `varchar(255)` | No | — | Not aggregated directly in Feature 15. |
| `source` | enum `ApplicationSource` | No | `OTHER` | Source-effectiveness grouping. |
| `sourceUrl` | `varchar(2048)` | Yes | — | Not read by Feature 15. |
| `location` | `varchar(255)` | Yes | — | Not read by Feature 15. |
| `workMode` | `varchar(100)` | Yes | — | Not read by Feature 15. |
| `salaryMin` | `decimal(14,2)` | Yes | — | Not read by Feature 15. |
| `salaryMax` | `decimal(14,2)` | Yes | — | Not read by Feature 15. |
| `currency` | `varchar(3)` | No | `"INR"` | Not read by Feature 15. |
| `description` | `text` | Yes | — | Not read by Feature 15. |
| `descriptionJson` | `jsonb` | Yes | — | Not read by Feature 15. |
| `appliedAt` | `date` | Yes | — | Preferred date for time buckets and range selection. |
| `stage` | enum `ApplicationStage` | No | `SAVED` | Stage distribution and response rule. |
| `outcome` | enum `ApplicationOutcome` | No | `NONE` | Response, rejection, and withdrawal rule. |
| `priority` | `int` | No | `0` | Not read by Feature 15. |
| `archived` | `boolean` | No | `false` | Archived rows remain included because they are still user-owned history. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Fallback date when `appliedAt` is `NULL`. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Not read by Feature 15. |
| `deletedAt` | `timestamptz(6)` | Yes | — | Analytics requires `NULL`. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |
| `companyId` | `companies.id` | `RESTRICT` | `CASCADE` |
| `targetRoleId` | `target_roles.id` | `SET NULL` | `CASCADE` |

Inverse relations include `events`, `contacts`, `tags`, `artifacts`, `coverLetters`, `interviewSessions`, and `calendarEvents`.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (companyId)`, `INDEX (targetRoleId)`, `INDEX (stage)`, `INDEX (source)`, `INDEX (appliedAt)`, `INDEX (archived)`, `INDEX (createdAt)`.
- Raw check `applications_salary_bounds_chk CHECK ("salaryMin" IS NULL OR "salaryMax" IS NULL OR "salaryMin" <= "salaryMax")`.
- Raw indexes `applications_title_trgm_idx` and `applications_description_trgm_idx` are not used by Feature 15.
- No analytics write.

### `companies`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`; `CASCADE` on delete. |
| `name` | `varchar(255)` | No | — | Company label in linked upcoming actions. |
| `domain` | `varchar(255)` | Yes | — | Not read by Feature 15. |
| `industry` | `varchar(255)` | Yes | — | Not read by Feature 15. |
| `companySize` | `varchar(100)` | Yes | — | Not read by Feature 15. |
| `location` | `varchar(255)` | Yes | — | Not read by Feature 15. |
| `website` | `varchar(2048)` | Yes | — | Not read by Feature 15. |
| `linkedinUrl` | `varchar(2048)` | Yes | — | Not read by Feature 15. |
| `notes` | `text` | Yes | — | Not read by Feature 15. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |

Inverse relation: `applications Application[]`.

#### Indexes and constraints

- `PRIMARY KEY (id)`, `UNIQUE (tenantId, name)`.
- `INDEX (domain)`, `INDEX (industry)`; raw `companies_name_trgm_idx` is not used by Feature 15.
- No analytics write.

### `target_roles`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key and `roleId` filter value. |
| `userId` | `uuid` | No | — | FK to `users.id`; `CASCADE` on delete. |
| `title` | `varchar(255)` | No | — | Role filter label. |
| `description` | `text` | Yes | — | Not read by Feature 15. |
| `locationPreference` | `varchar(255)` | Yes | — | Not read by Feature 15. |
| `workMode` | `varchar(100)` | Yes | — | Not read by Feature 15. |
| `minSalary` | `decimal(14,2)` | Yes | — | Not read by Feature 15. |
| `maxSalary` | `decimal(14,2)` | Yes | — | Not read by Feature 15. |
| `currency` | `varchar(3)` | No | `"INR"` | Not read by Feature 15. |
| `isActive` | `boolean` | No | `true` | Filter options show paused roles but sort active first. |
| `priority` | `int` | No | `0` | Not used by Feature 15 ordering. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `userId` | `users.id` | `CASCADE` | `CASCADE` |

Inverse relations: `skills TargetRoleSkill[]`, `applications Application[]`.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (userId)`, `INDEX (isActive)`, `INDEX (priority)`.
- Raw check `target_roles_salary_bounds_chk CHECK ("minSalary" IS NULL OR "maxSalary" IS NULL OR "minSalary" <= "maxSalary")`.
- Raw partial unique index `target_roles_one_active_title_per_user_uq ON "target_roles" ("userId", lower("title")) WHERE "isActive" = TRUE`.
- No analytics write.

### `target_role_skills`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `targetRoleId` | `uuid` | No | — | Composite PK part; FK to `target_roles.id`; `CASCADE` on delete. |
| `skillId` | `uuid` | No | — | Composite PK part; FK to `skills.id`; `RESTRICT` on delete. |
| `importance` | `int` | No | `0` | Not read by Feature 15. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `targetRoleId` | `target_roles.id` | `CASCADE` | `CASCADE` |
| `skillId` | `skills.id` | `RESTRICT` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (targetRoleId, skillId)`, `INDEX (skillId)`.
- No Feature 15 write.

### `skills`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key and intersection key. |
| `name` | `varchar(120)` | No | — | Unique display name. |
| `category` | `varchar(120)` | Yes | — | Not read by Feature 15. |
| `description` | `text` | Yes | — | Not read by Feature 15. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

#### Relations and cascade rules

Inverse relations: `profileSkills ProfileSkill[]`, `targetRoleSkills TargetRoleSkill[]`; both child FKs use `RESTRICT` on skill delete.

#### Indexes and constraints

- `PRIMARY KEY (id)`, `UNIQUE (name)`, `INDEX (category)`.
- No analytics write.

### `profiles`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key used by `profile_skills` lookup. |
| `userId` | `uuid` | No | — | Unique FK to `users.id`; `CASCADE` on delete. |
| `headline` | `varchar(255)` | Yes | — | Not read by Feature 15. |
| `summary` | `text` | Yes | — | Not read by Feature 15. |
| `location` | `varchar(255)` | Yes | — | Not read by Feature 15. |
| `website` | `varchar(2048)` | Yes | — | Not read by Feature 15. |
| `linkedinUrl` | `varchar(2048)` | Yes | — | Not read by Feature 15. |
| `githubUrl` | `varchar(2048)` | Yes | — | Not read by Feature 15. |
| `privacy` | enum `ProfilePrivacy` | No | `PRIVATE` | Not read by Feature 15. |
| `completeness` | `int` | No | `0` | Not read by Feature 15. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `userId` | `users.id` | `CASCADE` | `CASCADE` |

Inverse relation: `profileSkills ProfileSkill[]`.

#### Indexes and constraints

- `PRIMARY KEY (id)`, `UNIQUE (userId)`, `INDEX (privacy)`.
- No analytics write.

### `profile_skills`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `profileId` | `uuid` | No | — | Composite PK part; FK to `profiles.id`; `CASCADE` on delete. |
| `skillId` | `uuid` | No | — | Composite PK part; FK to `skills.id`; `RESTRICT` on delete. |
| `proficiencyLevel` | `int` | Yes | — | Not read by Feature 15. |
| `yearsOfExperience` | `decimal(5,2)` | Yes | — | Not read by Feature 15. |
| `evidence` | `jsonb` | Yes | — | Not read by Feature 15. |
| `sortOrder` | `int` | No | `0` | Not read by Feature 15. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `profileId` | `profiles.id` | `CASCADE` | `CASCADE` |
| `skillId` | `skills.id` | `RESTRICT` | `CASCADE` |

#### Indexes and constraints

- `PRIMARY KEY (profileId, skillId)`, `INDEX (skillId)`.
- Skill progress is an in-memory intersection of `target_role_skills.skillId` and `profile_skills.skillId`; no inference from resumes or generated text.
- No analytics write.

### Roadmap progress tables

`roadmaps`, `user_roadmaps`, `roadmap_milestones`, `roadmap_tasks`, and `user_task_progress` keep the exact columns, types, defaults, indexes, constraints, foreign keys, and cascade rules documented in the Feature 12 section. Feature 15 reads only `roadmaps.id`, `roadmaps.roleName`, `user_roadmaps.id`, `user_roadmaps.roadmapId`, `user_roadmaps.status`, `user_roadmaps.tenantId`, `user_roadmaps.userId`, `roadmap_milestones.roadmapId`, `roadmap_tasks.id`, `user_task_progress.taskId`, `user_task_progress.userId`, `user_task_progress.status`, and `user_task_progress.userRoadmapId`. It filters `user_roadmaps.status <> ARCHIVED`, `user_task_progress.status = COMPLETED`, and `user_roadmaps.tenantId` to accessible tenants. Roadmaps have a text `roleName` but no `targetRoleId` FK, so the role filter does not alter this section and no total is reattributed.

### Reused action source tables

The dashboard action helper keeps the exact contracts documented in Features 10, 11, 12, and 14. Feature 15 reads the following columns and applies the same ownership and tenant filters:

| Table | Columns read | Scope rule |
|---|---|---|
| `interview_sessions` | `id`, `title`, `scheduledAt`, `startedAt`, `createdAt`, `status`, `applicationId`, `userId`, `tenantId` | Owned user, accessible tenant, scheduled/in-progress status. |
| `applications` | `id`, `title`, `targetRoleId`, `companyId` | Linked application links an action to the role filter. |
| `companies` | `name` | Linked application company label. |
| `calendar_events` | `id`, `title`, `startAt`, `allDay`, `applicationId`, `status`, `deletedAt`, `userId`, `tenantId` | Owned user, accessible tenant, confirmed/tentative, future, non-deleted. |
| `revision_schedules` | `id`, `targetType`, `targetId`, `dueAt`, `status`, `userId`, `tenantId` | Owned user, accessible tenant, scheduled today or due. |
| `dsa_problems` | `id`, `title`, `userId`, `tenantId`, `deletedAt` | Owned, non-deleted DSA revision title. |
| `notes` | `id`, `title`, `userId`, `tenantId`, `deletedAt` | Owned, non-deleted note revision title. |
| `interview_answers` | `id`, `prompt`, `sessionId` | Parent interview session owned by the user. |
| `roadmap_tasks` | `id`, `title`, explicit user-progress link | Roadmap revision title. |

No action, reminder, revision, or event row is created, updated, or deleted by Feature 15.

### Feature 15 enums

| PostgreSQL enum | Values | Feature 15 use |
|---|---|---|
| `ApplicationStage` | `SAVED`, `APPLIED`, `SCREENING`, `ASSESSMENT`, `INTERVIEW`, `OFFER`, `REJECTED`, `WITHDRAWN`, `CLOSED` | Stage distribution and response eligibility. |
| `ApplicationSource` | `JOB_BOARD`, `REFERRAL`, `COMPANY_SITE`, `RECRUITER`, `CAMPUS`, `LINKEDIN`, `COLD_EMAIL`, `OTHER` | Source-effectiveness grouping. |
| `ApplicationOutcome` | `NONE`, `OFFER`, `REJECTED`, `WITHDRAWN`, `NO_RESPONSE`, `ACCEPTED` | Response and rejection classification. |
| `UserRoadmapStatus` | `NOT_STARTED`, `ACTIVE`, `PAUSED`, `COMPLETED`, `ARCHIVED` | Excludes archived user roadmaps. |
| `TaskStatus` | `NOT_STARTED`, `IN_PROGRESS`, `BLOCKED`, `COMPLETED`, `SKIPPED` | Counts only explicit `COMPLETED` task rows. |

### Transaction boundaries

Feature 15 is read-only and uses no transaction. Each service call resolves workspace access and target-role ownership before issuing parallel read queries, then aggregates in memory. No metric table is written and no record state changes as a side effect of viewing analytics.

---

## Feature 16: Notifications (P0)

Feature 16 adds no schema objects. It writes only the existing `notification_preferences`, `notifications`, `notification_deliveries`, and `notification_batches` tables. `notification_templates` is part of the same schema family but is not written in P0: `notifications.templateId` is left `NULL` and all copy comes from application constants. No source record is changed when an in-app update is derived. Every notification row is scoped to the session user and an accessible active tenant; preference and batch rows are scoped to the session user.

Email delivery is disabled unless both `RESEND_API_KEY` and `NOTIFICATION_EMAIL_FROM` are present in server-only environment variables and the user explicitly enables the category's email channel. The provider request is a direct HTTPS call from the server; no SDK dependency is added. Email subject and body are generic and contain no job, company, salary, token, or security detail.

### Scope and write behaviour

| Table | Read | Write | Feature 16 purpose |
|---|---|---|---|
| `tenants` | Yes | No | Accessible workspace check and workspace label. |
| `memberships` | Yes | No | Resolve active tenant membership. |
| `users` | Yes | No | Session user, display time zone, and email recipient. |
| `reminders` | Yes | No | Derive due in-app reminders. |
| `revision_schedules` | Yes | No | Derive due DSA, interview, roadmap, and note revisions. |
| `calendar_events` | Yes | No | Derive follow-up notices. |
| `ai_artifacts` | Yes | No | Derive completed AI result notices. |
| `audit_logs` | Yes | No | Derive account/security notices. |
| `notification_preferences` | Yes | Yes | Granular category/channel state and email quiet hours. |
| `notification_templates` | No | No | Existing catalog; unused by P0. |
| `notifications` | Yes | Yes | Grouped in-app items and generic email records. |
| `notification_deliveries` | Yes | Yes | Email provider result, attempts, and suppression reason. |
| `notification_batches` | Yes | Yes | One group per category, noun, and UTC day. |

### Read-only source columns

| Table | Columns read | Filter |
|---|---|---|
| `reminders` | `id`, `targetType`, `targetId`, `eventId`, `remindAt`, `tenantId`, `userId`, `channel`, `status` | `IN_APP`, `SCHEDULED`, inside the seven-day lookback up to the current instant. Full contract in Feature 14. |
| `revision_schedules` | `id`, `targetType`, `targetId`, `dueAt`, `status`, `tenantId`, `userId` | `SCHEDULED` or `DUE`, UTC due date inside the seven-day lookback. Full contract in Feature 11. |
| `calendar_events` | `id`, `startAt`, `source`, `status`, `deletedAt`, `tenantId`, `userId` | `FOLLOW_UP`, `CONFIRMED` or `TENTATIVE`, non-deleted. Full contract in Feature 14. |
| `ai_artifacts` | `id`, `type`, `status`, `createdAt`, `deletedAt`, `tenantId`, `userId` | `READY` or `NEEDS_REVIEW`, non-deleted, created within one day. Full contract in Feature 8. |
| `audit_logs` | Full table below | Selected security actions owned by the user and occurred within one day. |
| `users` | `id`, `email`, `timezone` | Session user only. Full contract above. |

### `audit_logs`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `tenantId` | `uuid` | Yes | — | FK to `tenants.id`; `SET NULL` on tenant delete. |
| `userId` | `uuid` | Yes | — | FK to `users.id`; `SET NULL` on user delete. |
| `action` | enum `AuditAction` | No | — | Feature 16 reads only the security subset: `LOGIN`, `MFA_ENABLED`, `MFA_DISABLED`, `PERMISSION_CHANGE`, `BILLING_CHANGE`, `ADMIN_IMPERSONATION`, `DATA_DELETION`. |
| `targetType` | `varchar(100)` | No | — | Not used in notification text. |
| `targetId` | `uuid` | Yes | — | Not used in notification text. |
| `context` | `jsonb` | Yes | — | Never read by Feature 16; may contain request context. |
| `ipAddress` | `varchar(64)` | Yes | — | Never read or sent by Feature 16. |
| `userAgent` | `text` | Yes | — | Never read or sent by Feature 16. |
| `occurredAt` | `timestamptz(6)` | No | `now()` | Event time used for the one-day security window. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `SET NULL` | `CASCADE` |
| `userId` | `users.id` | `SET NULL` | `CASCADE` |

Inverse relations: `tenant` and `user`. Feature 16 filters by `userId` from the session and does not expose `context`, `ipAddress`, or `userAgent`.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (action)`, `INDEX (targetType, targetId)`, `INDEX (occurredAt)`.
- No Feature 16 write or additional constraint.

### `notification_preferences`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `userId` | `uuid` | No | — | FK to `users.id`; session user. |
| `category` | enum `NotificationCategory` | No | — | One of the nine supported categories. |
| `channel` | enum `NotificationChannel` | No | — | `IN_APP`, `EMAIL`, or `PUSH`. P0 never writes `PUSH`. |
| `enabled` | `boolean` | No | `true` | Explicit user choice; effective default without a row is `true` for `IN_APP` and `false` for `EMAIL`. |
| `quietHoursStart` | `varchar(5)` | Yes | — | `HH:mm`, 24-hour clock; email only in P0. |
| `quietHoursEnd` | `varchar(5)` | Yes | — | `HH:mm`, 24-hour clock; email only in P0. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Last explicit preference save. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `userId` | `users.id` | `CASCADE` | `CASCADE` |

Inverse relation: `user`.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `UNIQUE (userId, category, channel)`, used by Prisma `upsert`.
- `INDEX (enabled)`.
- The service requires both quiet-hour fields or neither, and clears both when `enabled = false`. `PUSH` is exposed as unavailable and is rejected with `403 FORBIDDEN` if submitted.

### `notification_templates`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `key` | `varchar(100)` | No | — | Globally unique template key. |
| `category` | enum `NotificationCategory` | No | — | Template category. |
| `channel` | enum `NotificationChannel` | No | — | Template channel. |
| `version` | `integer` | No | `1` | Version number. |
| `subject` | `varchar(255)` | Yes | — | Optional email subject. |
| `body` | `text` | No | — | Template body. |
| `isActive` | `boolean` | No | `true` | Active flag. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Update time. |

#### Relations and cascade rules

There are no foreign keys from this table. Inverse relation: `notifications` through `notifications.templateId`.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `UNIQUE (key)` and `UNIQUE (key, version)`.
- `INDEX (isActive)`.
- Feature 16 performs no read or write on this table; existing rows, if any, are untouched.

### `notifications`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. Feature 16 derives deterministic UUIDs from user, group key, and UTC window so repeated reads do not duplicate grouped rows. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`; accessible workspace. |
| `userId` | `uuid` | No | — | FK to `users.id`; session user. |
| `category` | enum `NotificationCategory` | No | — | Grouped event category. |
| `channel` | enum `NotificationChannel` | No | — | `IN_APP` for the centre, `EMAIL` for the generic mail record. `PUSH` is never written. |
| `templateId` | `uuid` | Yes | — | FK to `notification_templates.id`; left `NULL` by Feature 16. |
| `title` | `varchar(255)` | No | — | Generic in-app title or the constant email subject. |
| `body` | `text` | No | — | Safe summary; no company, salary, token, or security detail. |
| `data` | `jsonb` | Yes | — | Contains `batchId`, `count`, in-app `href`, `sourceKeys`, and `generatedBy`. Links are internal paths only. |
| `status` | enum `NotificationStatus` | No | `QUEUED` | Feature 16 writes `SENT`, `READ`, `FAILED`, or `CANCELED`; never `QUEUED` for a generated row. |
| `readAt` | `timestamptz(6)` | Yes | — | Set on explicit mark-read and dismiss actions. |
| `sentAt` | `timestamptz(6)` | Yes | — | Set when generated in-app or when the email provider accepts the message. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |
| `templateId` | `notification_templates.id` | `SET NULL` | `CASCADE` |

Inverse relations: `tenant`, `user`, `template`, and `deliveries`.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (category)`, `INDEX (status)`, `INDEX (createdAt)`.
- There is no database unique constraint on the group key. Uniqueness comes from deterministic IDs plus the `notification_batches` unique key.
- `sourceKeys` is capped at the most recent 100 events per row so `data` remains bounded.
- A `CANCELED` in-app row is never regenerated from the same group.

### `notification_deliveries`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. Feature 16 derives a deterministic UUID from the email notification ID. |
| `notificationId` | `uuid` | No | — | FK to `notifications.id`; owning email notification. |
| `channel` | enum `NotificationChannel` | No | — | Always `EMAIL` in Feature 16. |
| `provider` | `varchar(100)` | Yes | — | `RESEND` when configured; `NULL` when suppressed because no provider exists. |
| `providerMessageId` | `varchar(255)` | Yes | — | Provider message ID when accepted; otherwise `NULL`. |
| `status` | enum `NotificationDeliveryStatus` | No | `QUEUED` | Feature 16 writes `DELIVERED`, `FAILED`, or `SUPPRESSED`; never `QUEUED`, `SENT`, or `BOUNCED`. |
| `attempts` | `integer` | No | `0` | `0` for suppression, `1` per server send attempt. |
| `error` | `text` | Yes | — | Generic reason for suppression or failure. |
| `deliveredAt` | `timestamptz(6)` | Yes | — | Set only when the provider accepts the message. |
| `bouncedAt` | `timestamptz(6)` | Yes | — | Left `NULL`; no provider webhook is implemented. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Last delivery write. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `notificationId` | `notifications.id` | `CASCADE` | `CASCADE` |

Inverse relation: `notification`.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (notificationId)`, `INDEX (status)`, `INDEX (providerMessageId)`.
- One delivery row per deterministic email notification; repeated writes update the same row and increment `attempts` only on an actual send attempt.

### `notification_batches`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. Feature 16 uses the same deterministic UUID as the grouped in-app notification. |
| `userId` | `uuid` | Yes | — | FK to `users.id`; always set to the session user by Feature 16. |
| `category` | enum `NotificationCategory` | No | — | Group category. |
| `key` | `varchar(255)` | No | — | `${category}:${noun}:${UTC date}`, for example `CALENDAR:reminder:2026-11-26`. |
| `count` | `integer` | No | `0` | Number of unique source records added to the group. |
| `windowStart` | `timestamptz(6)` | No | — | UTC midnight of the group's event date. |
| `windowEnd` | `timestamptz(6)` | No | — | `windowStart` plus one UTC day. |
| `dispatched` | `boolean` | No | `false` | Feature 16 sets `true` when the group has been materialized. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `userId` | `users.id` | `CASCADE` | `CASCADE` |

Inverse relation: `user`.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `UNIQUE (userId, category, key, windowStart)`, used by Prisma `upsert`.
- `INDEX (dispatched)`.
- No global or cross-user batch is created.

### Feature 16 enums

| PostgreSQL enum | Values | Feature 16 use |
|---|---|---|
| `NotificationCategory` | `APPLICATION`, `CALENDAR`, `DSA`, `ROADMAP`, `AI`, `INTERVIEW`, `BILLING`, `SECURITY`, `PRODUCT` | Granular preference rows, grouping, and list filters. |
| `NotificationChannel` | `IN_APP`, `EMAIL`, `PUSH` | `IN_APP` and `EMAIL` are active. `PUSH` is displayed as unavailable and is never written. |
| `NotificationStatus` | `QUEUED`, `SENT`, `READ`, `FAILED`, `CANCELED` | Generated rows use `SENT`, `READ`, `FAILED`, or `CANCELED`. |
| `NotificationDeliveryStatus` | `QUEUED`, `SENT`, `DELIVERED`, `BOUNCED`, `FAILED`, `SUPPRESSED` | Email writes use `DELIVERED`, `FAILED`, or `SUPPRESSED`. |
| `AuditAction` | `CREATE`, `UPDATE`, `DELETE`, `READ`, `EXPORT`, `LOGIN`, `LOGOUT`, `MFA_ENABLED`, `MFA_DISABLED`, `PERMISSION_CHANGE`, `BILLING_CHANGE`, `ADMIN_IMPERSONATION`, `DATA_DELETION` | Feature 16 reads only the security subset listed in the `audit_logs` section. |

### Grouping, limits, and transaction boundaries

1. **Derivation:** load due reminders, revisions, follow-ups, recent AI artifacts, and recent security audit logs in one parallel read. Source rows are never updated.
2. **Grouping:** build `${category}:${noun}:${UTC date}` keys. One batch and one in-app notification are materialized per group, with unique source keys preventing repeat counting. In-app and email source keys are tracked separately in each notification's `data.sourceKeys`, so enabling one channel after the other has already processed a source still evaluates that channel; the batch count only increases for a source not yet tracked by either channel.
3. **Preferences:** if both in-app and email are disabled for a category, no batch or notification is written. Effective defaults are in-app enabled and email disabled.
4. **In-app write:** upsert the batch, then upsert a `SENT` in-app notification with `data.href` pointing to an internal record. A new source event sets a previously read row back to `SENT` with `readAt = NULL`; a `CANCELED` row is skipped.
5. **Email control:** email is skipped unless the provider is configured and the category is enabled. Quiet hours use the user's IANA time zone; the daily cap is five accepted email notifications since UTC midnight, counted from `EMAIL` notifications in `QUEUED` or `SENT`.
6. **Email write:** suppression writes a `CANCELED` notification and a `SUPPRESSED` delivery with a generic reason. An accepted send writes a `SENT` notification and a `DELIVERED` delivery; a rejected or unreachable provider writes a `FAILED` notification and delivery.
7. **User actions:** mark-read writes `READ` and `readAt`; dismiss writes `CANCELED` and `readAt`. Both are scoped to the session user and accessible tenant. Preference saves upsert one row per category/channel.
8. No provider webhook, bounce handling, push delivery, external calendar sync, or email attachment is implemented. No source record, template row, or analytics metric is written by Feature 16.

---

## Feature 17: Integrations (P0)

Feature 17 adds no schema objects. It writes the existing `external_import_drafts` table for manual job-description imports and optionally writes the existing `companies`, `applications`, and `application_events` tables on explicit application creation. Pasted text is untrusted plain data: it is stored only on an explicit save, validated into a versioned `jsonb` payload, displayed with plain-text rendering, and never used as instructions, code, commands, or provider input. No external HTTP, OAuth, file upload, AI parsing, auto-apply, email, or employer submission is performed.

### Scope and write behaviour

| Table | Read | Write | Feature 17 purpose |
|---|---|---|---|
| `tenants` | Yes | No | Accessible workspace check and draft tenant. |
| `memberships` | Yes | No | Resolve active tenant membership. |
| `users` | Yes | No | Session user, display time zone, and draft owner. |
| `external_import_drafts` | Yes | Yes | Manual job-description drafts and review state. |
| `companies` | No | Yes | Upsert a company only when an application is explicitly created. |
| `applications` | Yes | Yes | Internal application created from confirmed draft fields. |
| `application_events` | No | Yes | One `CREATED` event for the new application. |

The `applications` and `companies` column, relation, index, and constraint contracts are documented in the Feature 15 section above. Feature 17 writes `companies.tenantId` and `companies.name`; it writes `applications.tenantId`, `userId`, `companyId`, `title`, `source`, `sourceUrl`, `location`, `workMode`, `salaryMin`, `salaryMax`, `currency`, `description`, `appliedAt`, `stage`, `outcome`, and `priority`. It leaves `targetRoleId`, `descriptionJson`, `archived`, and `deletedAt` at their defaults. No plan, quota, billing, or usage table is read or written.

### `external_import_drafts`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `tenantId` | `uuid` | No | — | FK to `tenants.id`; accessible workspace. |
| `userId` | `uuid` | No | — | FK to `users.id`; draft owner. |
| `provider` | enum `IntegrationProvider` | Yes | — | Always `NULL`; Feature 17 never connects an external provider. |
| `sourceType` | enum `ImportSourceType` | No | — | Always `JOB_DESCRIPTION`. |
| `externalId` | `varchar(255)` | Yes | — | Always `NULL`; no external identifier exists. |
| `title` | `varchar(255)` | Yes | — | Display title derived only from user-entered hints, truncated to 255 characters. |
| `payload` | `jsonb` | No | — | Versioned application-validated JSON envelope, described below. |
| `status` | enum `ImportDraftStatus` | No | `PENDING` | Feature 17 writes `PENDING`, `REVIEW_CONFIRMED`, or `REJECTED`; never `FAILED`. |
| `error` | `text` | Yes | — | `NULL` for drafts created by Feature 17. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Last explicit status or payload write. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `tenantId` | `tenants.id` | `CASCADE` | `CASCADE` |
| `userId` | `users.id` | `CASCADE` | `CASCADE` |

Inverse relations: `externalImportDrafts` on `tenant` and `user`. There is no FK from `applicationId` because the linked application UUID is stored inside `payload`; the service verifies that the linked application belongs to the same owner and tenant before treating it as an existing record.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (sourceType)`, `INDEX (status)`.
- No unique constraint. Every query is scoped by `userId` and accessible `tenantId`.
- `payload` is validated by `importPayloadSchema` before every write and read. Its shape is `{ version: 1, sourceType: "JOB_DESCRIPTION", text, charCount, titleHint, companyHint, sourceUrl, importedAt, applicationId }`. `charCount` is a non-negative integer equal to the stored text length; all hint fields are strings or `null`; `applicationId` is a UUID or `null`.
- Pasted text is bounded to 20,000 characters by the application before insert; the database column is `jsonb` and has no text-length constraint.
- No provider, external ID, file asset, or attachment is written.

### `application_events`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `applicationId` | `uuid` | No | — | FK to `applications.id`; owning application. |
| `type` | enum `ApplicationEventType` | No | — | Feature 17 writes `CREATED`. |
| `fromStage` | enum `ApplicationStage` | Yes | — | Left `NULL` by Feature 17. |
| `toStage` | enum `ApplicationStage` | Yes | — | Feature 17 writes `SAVED`. |
| `note` | `text` | Yes | — | Left `NULL`; pasted job-description text is never copied here. |
| `occurredAt` | `timestamptz(6)` | No | `now()` | Event time. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Creation time. |

#### Relations and cascade rules

| Field | Target | On delete | On update |
|---|---|---|---|
| `applicationId` | `applications.id` | `CASCADE` | `CASCADE` |

Inverse relation: `application`.

#### Indexes and constraints

- `PRIMARY KEY (id)`.
- `INDEX (applicationId)`, `INDEX (type)`, `INDEX (occurredAt)`.
- Exactly one `CREATED` row is written per new application from this feature.

### Feature 17 enums

| PostgreSQL enum | Values | Feature 17 use |
|---|---|---|
| `IntegrationProvider` | `GOOGLE_CALENDAR`, `OUTLOOK`, `LINKEDIN`, `GITHUB`, `GMAIL` | `external_import_drafts.provider` is always `NULL`; no provider integration is used. |
| `ImportSourceType` | `RESUME_FILE`, `JOB_DESCRIPTION`, `LINKEDIN`, `GITHUB`, `CALENDAR` | Only `JOB_DESCRIPTION` is written. |
| `ImportDraftStatus` | `PENDING`, `REVIEW_CONFIRMED`, `REJECTED`, `FAILED` | Only `PENDING`, `REVIEW_CONFIRMED`, and `REJECTED` are written. `FAILED` is reserved and never set by this feature. |
| `ApplicationSource` | `JOB_BOARD`, `REFERRAL`, `COMPANY_SITE`, `RECRUITER`, `CAMPUS`, `LINKEDIN`, `COLD_EMAIL`, `OTHER` | Application creation defaults to `OTHER`; the user may choose any value in the form or REST body. |
| `ApplicationStage` | `SAVED`, `APPLIED`, `SCREENING`, `ASSESSMENT`, `INTERVIEW`, `OFFER`, `REJECTED`, `WITHDRAWN`, `CLOSED` | New applications and their `CREATED` event use `SAVED`. |
| `ApplicationOutcome` | `NONE`, `OFFER`, `REJECTED`, `WITHDRAWN`, `NO_RESPONSE`, `ACCEPTED` | New applications use `NONE`. |
| `ApplicationEventType` | `CREATED`, `STAGE_CHANGED`, `NOTE_ADDED`, `CONTACT_ADDED`, `FOLLOW_UP_SCHEDULED`, `FOLLOW_UP_COMPLETED`, `ARTIFACT_ATTACHED`, `OUTCOME_RECORDED` | New applications write `CREATED`. |

### Transaction boundaries and trust rules

1. **Save:** one `external_import_drafts` insert writes the versioned payload and `PENDING` status after explicit user action.
2. **Review:** one transaction re-reads the owned draft, requires `PENDING`, then writes `REVIEW_CONFIRMED` or `REJECTED`. A second decision returns `409 CONFLICT`; there is no silent overwrite or automatic reopen.
3. **Application creation:** one transaction re-checks `REVIEW_CONFIRMED`, reads the payload, upserts the company, creates the application, appends one `CREATED` event, and stores the new `applicationId` in the draft payload. If the payload already points to a live owned application, that ID is returned and no duplicate is created.
4. **Untrusted content:** pasted text is validated as a string, stored as data, and rendered as text. It is never parsed into instructions, permissions, system behavior, or a provider prompt, and it is never copied wholesale into an application description.
5. **Scope:** all reads and writes require the session user and an accessible active, non-deleted tenant. No cross-user or cross-workspace draft access exists.
6. No migration, new column, new enum value, email, external fetch, file upload, plan quota, billing write, or analytics metric is added by Feature 17.

---

## Feature 18: Admin, Support, and Feature Flags (P0)

Feature 18 adds no schema objects. It reads and writes existing admin, support, feature-flag, user, session, workspace, and billing-read tables. Every state-changing admin action writes exactly one `admin_actions` row and one `audit_logs` row in the same Prisma transaction. Impersonation lifecycle events are written only to `audit_logs` because no impersonation table or `AdminActionType` value exists. Billing tables are read-only; no invoice, subscription, provider, usage, or plan row is modified. Content management and abuse-report handling remain out of scope.

### Scope and write behaviour

| Table | Read | Write | Feature 18 purpose |
|---|---|---|---|
| `users` | Yes | Yes | Role/status lookups, admin lists, suspend/restore/soft-delete. |
| `sessions` | No | Yes | Revoke all sessions for a suspended or soft-deleted user. |
| `audit_logs` | Yes | Yes | Admin audit viewer and impersonation event chain. |
| `admin_actions` | No | Yes | Justified action trail for user, flag, and support state changes. |
| `support_cases` | Yes | Yes | Support queue, assignment, status, and resolution. |
| `support_case_messages` | Yes | Yes | Replies and internal notes. |
| `feature_flags` | Yes | Yes | Flag catalog, status, and default state. |
| `feature_flag_rules` | Yes | Yes | Scoped environment/cohort/workspace/plan/user overrides. |
| `tenants` | Yes | No | Workspace display and support-case tenant resolution. |
| `memberships` | Yes | No | User workspace list and flag evaluation context. |
| `plans` | Yes | No | Subscription plan key/name display and plan-scoped flag evaluation. |
| `subscriptions` | Yes | No | Subscription counts, user detail, and plan-scoped flag evaluation. |

### `users`

| Column | Type | Null | Default | Feature 18 use |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key and admin action target. |
| `name` | `varchar(120)` | No | `""` | Admin display label. |
| `email` | `varchar(320)` | No | — | Admin search, support-case display, and target audit context (truncated). |
| `emailVerified` | `boolean` | No | `false` | Read only by Better Auth; never changed by Feature 18. |
| `image` | `text` | Yes | — | Not used. |
| `platformRole` | enum `PlatformRole` | No | `USER` | Authorization. Feature 18 never writes this column. |
| `status` | enum `UserStatus` | No | `PENDING_VERIFICATION` | suspend/restore/soft-delete transitions. |
| `locale` | `varchar(10)` | No | `en` | Not used by the admin console. |
| `timezone` | `varchar(64)` | No | `UTC` | Not used by the admin console; labels are UTC. |
| `onboardingCompletedAt` | `timestamptz(6)` | Yes | — | Not used. |
| `lastLoginAt` | `timestamptz(6)` | Yes | — | Admin user detail. |
| `deletedAt` | `timestamptz(6)` | Yes | — | Set on soft delete and cleared on restore. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Admin user list sorting. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Implicit update timestamp. |

Indexes: `PRIMARY KEY (id)`, `UNIQUE (email)`, `INDEX (platformRole)`, `INDEX (status)`, `INDEX (createdAt)`. Inverse relations include `sessions`, `accounts`, `ownedTenants`, `memberships`, `adminActions` (admin and target), `supportCases` (owner and assignee), `supportCaseMessages`, and `auditLogs` (actor). The only Feature 18 writes are `status` and `deletedAt`; no privileged role change endpoint exists.

### `sessions`

| Column | Type | Null | Default | Feature 18 use |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Deleted with the user's active sessions. |
| `token` | `varchar(512)` | No | — | Never read, displayed, or logged by Feature 18. |
| `userId` | `uuid` | No | — | FK to `users.id`; targets session revocation. |
| `expiresAt` | `timestamptz(6)` | No | — | Not used directly. |
| `ipAddress` | `varchar(64)` | Yes | — | Not used by Feature 18. |
| `userAgent` | `text` | Yes | — | Not used by Feature 18. |
| `impersonatedByUserId` | `uuid` | Yes | — | **Unused.** It has no Prisma relation, FK, or index; impersonation is tracked through `audit_logs` instead. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Not used. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Not used. |

Indexes: `PRIMARY KEY (id)`, `UNIQUE (token)`, `INDEX (userId)`, `INDEX (expiresAt)`. FK: `userId → users.id` with `ON DELETE CASCADE` and `ON UPDATE CASCADE`. Feature 18 issues no Better Auth session during impersonation; it uses a separate signed HTTP-only cookie.

### `audit_logs`

| Column | Type | Null | Default | Feature 18 use |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key and audit list row ID. |
| `tenantId` | `uuid` | Yes | — | Optional support-case tenant; otherwise `NULL`. |
| `userId` | `uuid` | Yes | — | Actor/admin user ID. |
| `action` | enum `AuditAction` | No | — | All admin filter values plus `ADMIN_IMPERSONATION`. |
| `targetType` | `varchar(100)` | No | — | `ADMIN_ACTION` or `IMPERSONATION_REQUEST`. |
| `targetId` | `uuid` | Yes | — | Target user, flag-independent operation ID, or impersonation request ID. |
| `context` | `jsonb` | Yes | — | Sanitized scalar event metadata. |
| `ipAddress` | `varchar(64)` | Yes | — | Truncated request IP when available from REST routes. |
| `userAgent` | `text` | Yes | — | Truncated request user-agent when available from REST routes. |
| `occurredAt` | `timestamptz(6)` | No | `now()` | Audit filters and ordering. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Insert time. |

Indexes: `PRIMARY KEY (id)`, `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (action)`, `INDEX (targetType, targetId)`, `INDEX (occurredAt)`. FKs: `tenantId → tenants.id` with `ON DELETE SET NULL`, `ON UPDATE CASCADE`; `userId → users.id` with `ON DELETE SET NULL`, `ON UPDATE CASCADE`. Inverse relations: `tenant` and `user`.

Feature 18 writes only allow-listed scalar context keys: `event`, `operation`, `action`, `scope`, `status`, `key`, `reason`, `requesterId`, `targetUserId`, `approvedById`, `targetEmail`, `flagKey`, `caseId`, `durationMinutes`, `expiresAt`, `isInternal`, and `requestId`. Every state-changing write copies its required `reason` into both `AdminAction.metadata` and `AuditLog.context`, enabling one-to-one pairing. Strings are truncated to 500 characters. Raw request bodies, passwords, tokens, and full user-agent values are never written.

### `admin_actions`

| Column | Type | Null | Default | Feature 18 use |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `adminUserId` | `uuid` | No | — | FK to actor; required justification trail. |
| `targetUserId` | `uuid` | Yes | — | FK to target user for user actions; `NULL` for flag/support actions. |
| `tenantId` | `uuid` | Yes | — | FK to support-case tenant when known. |
| `action` | enum `AdminActionType` | No | — | `USER_SUSPEND`, `USER_RESTORE`, `USER_DELETE`, `MANAGE_FEATURE_FLAG`, or `RESOLVE_REPORT`. |
| `reason` | `text` | No | — | Required 20–1000 character justification from the admin. |
| `metadata` | `jsonb` | Yes | — | Sanitized operation, flag key, scope, case ID, or target email. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Action time. |

Indexes: `PRIMARY KEY (id)`, `INDEX (adminUserId)`, `INDEX (targetUserId)`, `INDEX (tenantId)`, `INDEX (action)`, `INDEX (createdAt)`. FKs: `adminUserId → users.id` with `ON DELETE RESTRICT`, `ON UPDATE CASCADE`; `targetUserId → users.id` with `ON DELETE SET NULL`, `ON UPDATE CASCADE`; `tenantId → tenants.id` with `ON DELETE SET NULL`, `ON UPDATE CASCADE`. Inverse relations: `admin`, `targetUser`, and `tenant`. Feature 18 never deletes an admin action row.

### `support_cases`

| Column | Type | Null | Default | Feature 18 use |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key and case detail ID. |
| `tenantId` | `uuid` | Yes | — | Derived from the target user's first membership; never caller-supplied. |
| `userId` | `uuid` | No | — | FK to the affected user. |
| `assignedAdminId` | `uuid` | Yes | — | FK to an assigned support/admin user. |
| `subject` | `varchar(255)` | No | — | Queue subject. |
| `description` | `text` | No | — | Initial case description and justification. |
| `status` | enum `SupportCaseStatus` | No | `OPEN` | Queue filter and status transition. |
| `priority` | `integer` | No | `0` | Queue priority, 0–5. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Queue label. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | Queue sort. |
| `resolvedAt` | `timestamptz(6)` | Yes | — | Set on resolve/close; cleared when reopened. |

Indexes: `PRIMARY KEY (id)`, `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (assignedAdminId)`, `INDEX (status)`, `INDEX (createdAt)`. FKs: `tenantId → tenants.id` with `ON DELETE SET NULL`, `ON UPDATE CASCADE`; `userId → users.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`; `assignedAdminId → users.id` with `ON DELETE SET NULL`, `ON UPDATE CASCADE`. Inverse relations: `tenant`, `user`, `assignedAdmin`, and `messages`.

### `support_case_messages`

| Column | Type | Null | Default | Feature 18 use |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `caseId` | `uuid` | No | — | FK to `support_cases.id`. |
| `authorUserId` | `uuid` | Yes | — | FK to the admin/support author. |
| `body` | `text` | No | — | Reply or internal note, 1–4000 characters. |
| `isInternal` | `boolean` | No | `false` | Internal-note badge and access separation. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Message order. |

Indexes: `PRIMARY KEY (id)`, `INDEX (caseId)`, `INDEX (authorUserId)`, `INDEX (createdAt)`. FKs: `caseId → support_cases.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`; `authorUserId → users.id` with `ON DELETE SET NULL`, `ON UPDATE CASCADE`. Inverse relations: `case` and `author`.

### `feature_flags`

| Column | Type | Null | Default | Feature 18 use |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key and rule parent. |
| `key` | `varchar(100)` | No | — | Unique uppercase key; `ADMIN_CONSOLE` may gate the console. |
| `description` | `text` | Yes | — | Admin display; empty input becomes `NULL`. |
| `status` | enum `FeatureFlagStatus` | No | `DRAFT` | Only `ACTIVE` flags evaluate to a rule or default value. |
| `defaultEnabled` | `boolean` | No | `false` | Fallback after all scoped rules. |
| `metadata` | `jsonb` | Yes | — | Created with `{ createdFrom: "ADMIN_CONSOLE" }`; never edited by this feature. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Detail label. |
| `updatedAt` | `timestamptz(6)` | No | Prisma `@updatedAt` | List label. |

Indexes: `PRIMARY KEY (id)`, `UNIQUE (key)`, `INDEX (status)`. Inverse relation: `rules`. When no `ADMIN_CONSOLE` row exists, the console remains enabled; a `SUPER_ADMIN` bypasses the flag so it can always be restored.

### `feature_flag_rules`

| Column | Type | Null | Default | Feature 18 use |
|---|---|---|---|---|
| `id` | `uuid` | No | Prisma `uuid()` | Primary key. |
| `flagId` | `uuid` | No | — | FK to `feature_flags.id`. |
| `scope` | enum `FeatureFlagScope` | No | — | Evaluation precedence scope. |
| `scopeValue` | `varchar(255)` | No | — | User ID, tenant ID, plan key, environment name, or `global`. |
| `enabled` | `boolean` | No | — | Effective value when the rule matches. |
| `createdAt` | `timestamptz(6)` | No | `now()` | Rule label. |

Indexes/constraints: `PRIMARY KEY (id)`, `UNIQUE (flagId, scope, scopeValue)`, `INDEX (flagId)`, plus the raw SQL check in `prisma/additional-constraints.sql` requiring non-empty `scope_value`. FK: `flagId → feature_flags.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`. Inverse relation: `flag`.

Evaluation precedence is `USER` → `TENANT` → `PLAN` → `ENVIRONMENT` → `GLOBAL` → `feature_flags.defaultEnabled`. An inactive or draft flag evaluates to `false`. Plan-scoped evaluation uses the user's `subscriptions.plan.key`; workspace-scoped evaluation uses `memberships.tenantId`.

### `tenants`, `memberships`, `plans`, and `subscriptions`

These tables are read-only in Feature 18.

| Table / column | Type | Feature 18 use |
|---|---|---|
| `tenants.id` | `uuid` | Workspace label and membership filter. |
| `tenants.name` | `varchar(255)` | Admin user detail workspace name. |
| `tenants.status` | enum `TenantStatus` | Workspace status label. |
| `memberships.userId` | `uuid` | Resolve the user's workspaces for flag evaluation. |
| `memberships.tenantId` | `uuid` | Workspace-scoped flag match and support-case tenant derivation. |
| `memberships.role` | enum `MembershipRole` | Workspace role label. |
| `plans.id` | `uuid` | Subscription plan relation. |
| `plans.key` | `varchar(100)` | Plan-scoped flag match and admin user list label. |
| `plans.name` | `varchar(255)` | Admin user detail subscription label. |
| `subscriptions.id` | `uuid` | User subscription row ID. |
| `subscriptions.userId` | `uuid` | User subscription lookup. |
| `subscriptions.tenantId` | `uuid` | Workspace association; not used for writes. |
| `subscriptions.planId` | `uuid` | FK to `plans.id` for plan metadata. |
| `subscriptions.status` | enum `SubscriptionStatus` | Admin overview counts, user detail, and status badge. |
| `subscriptions.cancelAtPeriodEnd` | `boolean` | User detail cancellation indicator. |
| `subscriptions.currentPeriodEnd` | `timestamptz(6)` | User detail period label. |

All existing indexes, unique constraints, foreign keys, and cascade rules for these tables remain unchanged. The partial unique constraint allowing one active subscription per user in `prisma/additional-constraints.sql` is not modified.

### Feature 18 enums

| PostgreSQL enum | Values | Feature 18 use |
|---|---|---|
| `PlatformRole` | `USER`, `SUPPORT`, `ADMIN`, `SUPER_ADMIN` | Authorization hierarchy. Never written by Feature 18. |
| `UserStatus` | `PENDING_VERIFICATION`, `ACTIVE`, `SUSPENDED`, `DELETED` | User actions; restore sets `ACTIVE`. |
| `TenantStatus` | `ACTIVE`, `SUSPENDED`, `ARCHIVED` | Read-only workspace label. |
| `MembershipRole` | `OWNER`, `MEMBER`, `BILLING`, `SUPPORT` | Read-only workspace role label. |
| `AuditAction` | `CREATE`, `UPDATE`, `DELETE`, `READ`, `EXPORT`, `LOGIN`, `LOGOUT`, `MFA_ENABLED`, `MFA_DISABLED`, `PERMISSION_CHANGE`, `BILLING_CHANGE`, `ADMIN_IMPERSONATION`, `DATA_DELETION` | Admin audit filter and event action. Only `UPDATE`, `DATA_DELETION`, and `ADMIN_IMPERSONATION` are written by Feature 18. |
| `AdminActionType` | `USER_SUSPEND`, `USER_RESTORE`, `USER_DELETE`, `RESET_MFA`, `VIEW_AUDIT`, `EXPORT_DATA`, `MANAGE_FEATURE_FLAG`, `RESOLVE_REPORT` | State-change trail. `RESET_MFA`, `VIEW_AUDIT`, and `EXPORT_DATA` remain unused. |
| `SupportCaseStatus` | `OPEN`, `IN_PROGRESS`, `WAITING`, `RESOLVED`, `CLOSED` | Support queue filters and transitions. |
| `FeatureFlagStatus` | `DRAFT`, `ACTIVE`, `INACTIVE`, `ARCHIVED` | Flag lifecycle. Only `ACTIVE` flags evaluate. |
| `FeatureFlagScope` | `GLOBAL`, `PLAN`, `TENANT`, `USER`, `ENVIRONMENT` | Rule scope and precedence. |
| `SubscriptionStatus` | `TRIALING`, `ACTIVE`, `PAST_DUE`, `CANCELED`, `INCOMPLETE`, `PAUSED` | Read-only subscription overview and detail. |

### Transaction boundaries and safety rules

1. **User actions:** one transaction updates `users.status`/`users.deletedAt`, deletes all matching `sessions`, and writes one `admin_actions` row plus one `audit_logs` row. Self-targeting and last-super-admin suspension/deletion are rejected before the transaction.
2. **Flag writes:** one transaction writes the flag or rule and exactly one `admin_actions` row plus one `audit_logs` row. Duplicate keys or rule tuples return `409 CONFLICT`.
3. **Support writes:** one transaction writes the case/message status change and exactly one `admin_actions` row plus one `audit_logs` row. Assignment validates the target admin role before writing.
4. **Impersonation:** request, approval, start, and stop each append one `ADMIN_IMPERSONATION` audit event. Approval must come from a different super admin; start is limited to the requester; duration is at most 30 minutes; stop is idempotent when no valid cookie exists.
5. **Read-only impersonation:** a verified active support-view cookie blocks every state-changing admin route except stop. No Better Auth session is created, no password or token is exposed, and `sessions.impersonatedByUserId` is not used.
6. No migration, new column, new enum value, external notification, billing write, content publication, abuse-report workflow, or analytics metric is added by Feature 18.

## Feature 19: Global Search (P1)

### Scope and read behaviour

Feature 19 is read-only. It resolves the session user's active, non-deleted workspaces through `memberships` and `tenants`, then searches only rows with `userId` equal to the session user and `tenantId` in that resolved set. No row is created, updated, deleted, soft-deleted, restored, or archived. No new table, column, enum, index, constraint, foreign key, cascade rule, migration, or environment variable is introduced.

Soft-deleted rows are excluded with `deletedAt IS NULL` wherever the table has that column. Archived notes remain visible and are labelled `Archived`; archived applications remain searchable and are labelled through their application context. `user_roadmaps` has no `deletedAt` column, so only ownership and workspace scope apply. Curated catalogue rows are reachable only through a user's adopted `user_roadmaps` row; no public or institutional roadmap is searched on its own.

Matching uses parameterized case-insensitive substring predicates against the columns listed below. `%` and `_` are literal characters and no raw SQL LIKE string is assembled. Results are ranked in memory by weighted exact/prefix/substring matches on the primary title before secondary fields; ties break by `updatedAt` descending and stable namespaced id ascending. The service fetches at most 2,000 rows per source, which covers the documented maximum of page 100 at 20 results per page.

### `users`, `tenants`, and `memberships`

These tables are read-only scope sources for Feature 19.

| Table / column | Type | Feature 19 use |
|---|---|---|
| `users.id` | `uuid` | Session-user ownership filter on every searched table. |
| `users.timezone` | `varchar(64)` | Timezone for `updatedLabel`. Falls back to `UTC`. |
| `users.deletedAt` | `timestamptz(6)` or null | Session validity is handled by Better Auth; no direct user-row query bypasses it. |
| `tenants.id` | `uuid` | `tenantId IN (...)` scope filter. |
| `tenants.status` | enum `TenantStatus` | Only `ACTIVE` workspaces are accepted. |
| `tenants.deletedAt` | `timestamptz(6)` or null | Only `NULL` workspaces are accepted. |
| `memberships.userId` | `uuid` | Resolve the session user's memberships. |
| `memberships.tenantId` | `uuid` | Candidate workspace IDs. |
| `memberships.status` | enum `MembershipStatus` | Only `ACTIVE` memberships are accepted. |

Existing indexes/constraints: `users` has `PRIMARY KEY (id)`, `UNIQUE (email)`, and `INDEX (platformRole)`, `INDEX (status)`, `INDEX (createdAt)`. `tenants` has `PRIMARY KEY (id)`, `UNIQUE (slug)`, and `INDEX (ownerId)`, `INDEX (type)`, `INDEX (status)`, `INDEX (createdAt)`. `memberships` has `PRIMARY KEY (id)`, `UNIQUE (tenantId, userId)`, and `INDEX (userId)`, `INDEX (role)`, `INDEX (status)`. FKs: `tenants.ownerId → users.id` with `ON DELETE RESTRICT`, `ON UPDATE CASCADE`; `memberships.tenantId → tenants.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`; `memberships.userId → users.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`; `memberships.invitedByUserId → users.id` with `ON DELETE SET NULL`, `ON UPDATE CASCADE`. All are unchanged.

### `applications` and `companies`

| Column | Type | Feature 19 use |
|---|---|---|
| `applications.id` | `uuid` | Stable result id prefix and detail href. |
| `applications.tenantId` | `uuid` | Workspace scope. |
| `applications.userId` | `uuid` | Ownership scope. |
| `applications.title` | `varchar(255)` | Match and highlight target. |
| `applications.location` | `varchar(255)` or null | Match and subtitle. |
| `applications.description` | `text` or null | Match and plain-text excerpt. |
| `applications.updatedAt` | `timestamptz(6)` | Ranking tie-break and label. |
| `applications.deletedAt` | `timestamptz(6)` or null | Soft-delete exclusion. |
| `companies.name` | `varchar(255)` | Match and subtitle through `applications.company`. |

Indexes/constraints: `applications` has `PRIMARY KEY (id)`, `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (companyId)`, `INDEX (targetRoleId)`, `INDEX (stage)`, `INDEX (source)`, `INDEX (appliedAt)`, `INDEX (archived)`, `INDEX (createdAt)`, plus the companion-SQL trigram indexes on title and description. `companies` has `PRIMARY KEY (id)`, `UNIQUE (tenantId, name)`, and `INDEX (domain)`, `INDEX (industry)`, plus the companion-SQL trigram index on name. FKs: `applications.tenantId → tenants.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`; `applications.userId → users.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`; `applications.companyId → companies.id` with `ON DELETE RESTRICT`, `ON UPDATE CASCADE`; `applications.targetRoleId → target_roles.id` with `ON DELETE SET NULL`, `ON UPDATE CASCADE`; `companies.tenantId → tenants.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`. All are unchanged.

### `resumes` and `resume_versions`

| Column | Type | Feature 19 use |
|---|---|---|
| `resumes.id` | `uuid` | Stable result id prefix and detail href. |
| `resumes.tenantId` | `uuid` | Workspace scope. |
| `resumes.userId` | `uuid` | Ownership scope. |
| `resumes.name` | `varchar(255)` | Match and highlight target for resume-name results. |
| `resumes.updatedAt` | `timestamptz(6)` | Ranking tie-break and label. |
| `resumes.deletedAt` | `timestamptz(6)` or null | Soft-delete exclusion. |
| `resume_versions.id` | `uuid` | Stable result id prefix for version results. |
| `resume_versions.resumeId` | `uuid` | Parent resume relation. |
| `resume_versions.versionNumber` | `integer` | Fallback title when a version has no label. |
| `resume_versions.label` | `varchar(255)` or null | Match and highlight target for version results. |
| `resume_versions.status` | enum `ResumeVersionStatus` | Subtitle only. |
| `resume_versions.updatedAt` | `timestamptz(6)` | Ranking tie-break and label. |

Indexes/constraints: `resumes` has `PRIMARY KEY (id)`, `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (templateId)`, `INDEX (isDefault)`. `resume_versions` has `PRIMARY KEY (id)`, `UNIQUE (resumeId, versionNumber)`, and `INDEX (resumeId)`, `INDEX (status)`. FKs: `resumes.tenantId → tenants.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`; `resumes.userId → users.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`; `resumes.templateId → resume_templates.id` with `ON DELETE SET NULL`, `ON UPDATE CASCADE`; `resume_versions.resumeId → resumes.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`. `resume_versions` has no direct `tenantId`, `userId`, or `deletedAt`, so its parent resume supplies the scope. All are unchanged.

### `notes` and `note_folders`

| Column | Type | Feature 19 use |
|---|---|---|
| `notes.id` | `uuid` | Stable result id prefix and detail href. |
| `notes.tenantId` | `uuid` | Workspace scope. |
| `notes.userId` | `uuid` | Ownership scope. |
| `notes.folderId` | `uuid` or null | Folder subtitle through `notes.folder`. |
| `notes.title` | `varchar(255)` | Match and highlight target. |
| `notes.content` | `text` | Match and plain-text excerpt. |
| `notes.archived` | `boolean` | Visible `Archived` subtitle label; not a filter. |
| `notes.updatedAt` | `timestamptz(6)` | Ranking tie-break and label. |
| `notes.deletedAt` | `timestamptz(6)` or null | Soft-delete exclusion. |
| `note_folders.name` | `varchar(255)` | Subtitle only. |

Indexes/constraints: `notes` has `PRIMARY KEY (id)`, `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (folderId)`, `INDEX (isPinned)`, `INDEX (archived)`, `INDEX (updatedAt)`, plus companion-SQL full-text and trigram indexes on title/content. `note_folders` has `PRIMARY KEY (id)`, `UNIQUE (userId, parentFolderId, name)`, and `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (parentFolderId)`. FKs: `notes.tenantId → tenants.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`; `notes.userId → users.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`; `notes.folderId → note_folders.id` with `ON DELETE SET NULL`, `ON UPDATE CASCADE`; `note_folders.tenantId → tenants.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`; `note_folders.userId → users.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`; `note_folders.parentFolderId → note_folders.id` with `ON DELETE SET NULL`, `ON UPDATE CASCADE`. All are unchanged.

### `roadmaps`, `user_roadmaps`, `roadmap_milestones`, and `roadmap_tasks`

| Column | Type | Feature 19 use |
|---|---|---|
| `user_roadmaps.id` | `uuid` | Roadmap detail href and stable result id prefix. |
| `user_roadmaps.tenantId` | `uuid` | Workspace scope. |
| `user_roadmaps.userId` | `uuid` | Ownership scope. |
| `user_roadmaps.roadmapId` | `uuid` | Join to curated or custom roadmap. |
| `user_roadmaps.status` | enum `UserRoadmapStatus` | Subtitle only. |
| `user_roadmaps.updatedAt` | `timestamptz(6)` | Ranking tie-break and label. |
| `roadmaps.roleName` | `varchar(255)` | Match and highlight target. |
| `roadmaps.description` | `text` or null | Match and plain-text excerpt. |
| `roadmap_milestones.id` | `uuid` | Stable result id prefix. |
| `roadmap_milestones.roadmapId` | `uuid` | Join to adopted roadmaps. |
| `roadmap_milestones.title` | `varchar(255)` | Match and highlight target. |
| `roadmap_milestones.description` | `text` or null | Match and plain-text excerpt. |
| `roadmap_milestones.updatedAt` | `timestamptz(6)` | Ranking tie-break and label. |
| `roadmap_tasks.id` | `uuid` | Stable result id prefix. |
| `roadmap_tasks.milestoneId` | `uuid` | Join to milestone and adopted roadmap. |
| `roadmap_tasks.title` | `varchar(255)` | Match and highlight target. |
| `roadmap_tasks.description` | `text` or null | Match and plain-text excerpt. |
| `roadmap_tasks.type` | enum `RoadmapTaskType` | Subtitle only. |
| `roadmap_tasks.updatedAt` | `timestamptz(6)` | Ranking tie-break and label. |

Indexes/constraints: `roadmaps` has `PRIMARY KEY (id)`, `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (roleName)`, `INDEX (isPublic)`, `INDEX (isActive)`. `user_roadmaps` has `PRIMARY KEY (id)`, `UNIQUE (userId, roadmapId)`, and `INDEX (tenantId)`, `INDEX (status)`. `roadmap_milestones` has `PRIMARY KEY (id)`, `INDEX (roadmapId)`, `INDEX (sortOrder)`. `roadmap_tasks` has `PRIMARY KEY (id)`, `INDEX (milestoneId)`, `INDEX (type)`, `INDEX (sortOrder)`. FKs: `roadmaps.tenantId → tenants.id` with `ON DELETE SET NULL`, `ON UPDATE CASCADE`; `roadmaps.userId → users.id` with `ON DELETE SET NULL`, `ON UPDATE CASCADE`; `user_roadmaps.tenantId → tenants.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`; `user_roadmaps.userId → users.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`; `user_roadmaps.roadmapId → roadmaps.id` with `ON DELETE RESTRICT`, `ON UPDATE CASCADE`; `roadmap_milestones.roadmapId → roadmaps.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`; `roadmap_tasks.milestoneId → roadmap_milestones.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`. All are unchanged.

### `dsa_problems`

| Column | Type | Feature 19 use |
|---|---|---|
| `dsa_problems.id` | `uuid` | Stable result id prefix and detail href. |
| `dsa_problems.tenantId` | `uuid` | Workspace scope. |
| `dsa_problems.userId` | `uuid` | Ownership scope. |
| `dsa_problems.title` | `varchar(255)` | Match and highlight target. |
| `dsa_problems.externalId` | `varchar(100)` or null | Match only. |
| `dsa_problems.pattern` | `varchar(255)` or null | Match and fallback snippet. |
| `dsa_problems.notes` | `text` or null | Match and plain-text excerpt. |
| `dsa_problems.difficulty` | enum `DsaDifficulty` | Subtitle only. |
| `dsa_problems.status` | enum `DsaStatus` | Subtitle only. |
| `dsa_problems.updatedAt` | `timestamptz(6)` | Ranking tie-break and label. |
| `dsa_problems.deletedAt` | `timestamptz(6)` or null | Soft-delete exclusion. |

Indexes/constraints: `PRIMARY KEY (id)`, `UNIQUE (userId, platform, externalId)`, and `INDEX (tenantId)`, `INDEX (userId)`, `INDEX (platform)`, `INDEX (difficulty)`, `INDEX (status)`, `INDEX (pattern)`, plus the companion-SQL title trigram index. FKs: `tenantId → tenants.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`; `userId → users.id` with `ON DELETE CASCADE`, `ON UPDATE CASCADE`. All are unchanged.

### Transaction boundaries and safety rules

1. No transaction is opened by Feature 19 because no write occurs.
2. No `AuditLog` or `AdminAction` row is written; a search is an ordinary authenticated read.
3. No full-text index, generated column, materialized view, or query cache table is added. Existing trigram and full-text indexes are reused where PostgreSQL can apply them, and the service additionally filters in application code for deterministic ranking.
4. Impersonation cannot expand scope: a support view uses its own short-lived cookie, and search continues to use the signed-in user's workspace memberships with read-only enforcement.
5. No migration, new column, new enum value, external submission, provider call, or analytics metric is added by Feature 19.

