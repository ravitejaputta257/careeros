-- CareerOS raw PostgreSQL constraints.
-- Apply after each Prisma migration: psql "$DATABASE_URL" -f prisma/additional-constraints.sql
--
-- Prisma maps only model names to snake_case tables. Field names are persisted as
-- camelCase columns, so every identifier is quoted here to match migration.sql.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Salary bounds.
ALTER TABLE "target_roles"
  ADD CONSTRAINT target_roles_salary_bounds_chk
  CHECK ("minSalary" IS NULL OR "maxSalary" IS NULL OR "minSalary" <= "maxSalary");

ALTER TABLE "applications"
  ADD CONSTRAINT applications_salary_bounds_chk
  CHECK ("salaryMin" IS NULL OR "salaryMax" IS NULL OR "salaryMin" <= "salaryMax");

-- Education and experience date integrity.
ALTER TABLE "education"
  ADD CONSTRAINT education_current_end_date_chk
  CHECK (NOT "current" OR "endDate" IS NULL);

ALTER TABLE "education"
  ADD CONSTRAINT education_date_order_chk
  CHECK ("endDate" IS NULL OR "startDate" IS NULL OR "endDate" >= "startDate");

ALTER TABLE "experiences"
  ADD CONSTRAINT experiences_current_end_date_chk
  CHECK (NOT "current" OR "endDate" IS NULL);

ALTER TABLE "experiences"
  ADD CONSTRAINT experiences_date_order_chk
  CHECK ("endDate" IS NULL OR "endDate" >= "startDate");

ALTER TABLE "projects"
  ADD CONSTRAINT projects_date_order_chk
  CHECK ("endDate" IS NULL OR "startDate" IS NULL OR "endDate" >= "startDate");

ALTER TABLE "certifications"
  ADD CONSTRAINT certifications_date_order_chk
  CHECK ("expiresAt" IS NULL OR "issuedAt" IS NULL OR "expiresAt" >= "issuedAt");

-- AI feedback rating range.
ALTER TABLE "ai_feedback"
  ADD CONSTRAINT ai_feedback_rating_chk
  CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5));

-- DSA integrity.
ALTER TABLE "dsa_attempts"
  ADD CONSTRAINT dsa_attempts_time_spent_chk
  CHECK ("timeSpentSec" >= 0);

ALTER TABLE "revision_schedules"
  ADD CONSTRAINT revision_schedules_interval_chk
  CHECK ("intervalDays" > 0);

ALTER TABLE "roadmap_milestones"
  ADD CONSTRAINT roadmap_milestones_estimated_days_chk
  CHECK ("estimatedDays" IS NULL OR "estimatedDays" > 0);

ALTER TABLE "roadmap_tasks"
  ADD CONSTRAINT roadmap_tasks_estimated_minutes_chk
  CHECK ("estimatedMinutes" IS NULL OR "estimatedMinutes" > 0);

ALTER TABLE "roadmap_task_dependencies"
  ADD CONSTRAINT roadmap_task_dependencies_no_self_chk
  CHECK ("taskId" <> "dependsOnTaskId");

-- Interview and calendar integrity.
ALTER TABLE "interview_feedback"
  ADD CONSTRAINT interview_feedback_target_chk
  CHECK ("answerId" IS NOT NULL OR "sessionId" IS NOT NULL);

ALTER TABLE "interview_answers"
  ADD CONSTRAINT interview_answers_time_spent_chk
  CHECK ("timeSpentSec" >= 0);

ALTER TABLE "calendar_events"
  ADD CONSTRAINT calendar_events_time_order_chk
  CHECK ("endAt" > "startAt");

ALTER TABLE "reminders"
  ADD CONSTRAINT reminders_target_chk
  CHECK ("eventId" IS NOT NULL OR "targetId" IS NOT NULL);

-- File integrity.
ALTER TABLE "file_assets"
  ADD CONSTRAINT file_assets_size_chk
  CHECK ("sizeBytes" > 0);

ALTER TABLE "file_assets"
  ADD CONSTRAINT file_assets_checksum_chk
  CHECK ("checksumSha256" ~ '^[a-f0-9]{64}$');

-- Notification preference quiet hours.
ALTER TABLE "notification_preferences"
  ADD CONSTRAINT notification_preferences_quiet_start_chk
  CHECK ("quietHoursStart" IS NULL OR "quietHoursStart" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');

ALTER TABLE "notification_preferences"
  ADD CONSTRAINT notification_preferences_quiet_end_chk
  CHECK ("quietHoursEnd" IS NULL OR "quietHoursEnd" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');

-- Billing integrity.
ALTER TABLE "subscriptions"
  ADD CONSTRAINT subscriptions_period_order_chk
  CHECK (
    "currentPeriodStart" IS NULL
    OR "currentPeriodEnd" IS NULL
    OR "currentPeriodEnd" >= "currentPeriodStart"
  );

ALTER TABLE "invoices"
  ADD CONSTRAINT invoices_amount_due_chk
  CHECK ("amountDue" >= 0);

ALTER TABLE "invoices"
  ADD CONSTRAINT invoices_amount_paid_chk
  CHECK ("amountPaid" >= 0);

ALTER TABLE "invoices"
  ADD CONSTRAINT invoices_paid_not_exceed_due_chk
  CHECK ("amountPaid" <= "amountDue");

ALTER TABLE "payment_methods"
  ADD CONSTRAINT payment_methods_expiry_month_chk
  CHECK ("expiryMonth" IS NULL OR ("expiryMonth" >= 1 AND "expiryMonth" <= 12));

ALTER TABLE "payment_methods"
  ADD CONSTRAINT payment_methods_expiry_year_chk
  CHECK ("expiryYear" IS NULL OR "expiryYear" >= 2000);

-- Non-empty text constraints.
ALTER TABLE "feature_flag_rules"
  ADD CONSTRAINT feature_flag_rules_scope_value_chk
  CHECK (length(trim("scopeValue")) > 0);

ALTER TABLE "dsa_problems"
  ADD CONSTRAINT dsa_problems_external_id_chk
  CHECK ("externalId" IS NULL OR length(trim("externalId")) > 0);

-- Partial unique constraints Prisma cannot express.
CREATE UNIQUE INDEX IF NOT EXISTS resumes_one_default_per_user_uq
  ON "resumes" ("userId")
  WHERE "isDefault" = TRUE AND "deletedAt" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS target_roles_one_active_title_per_user_uq
  ON "target_roles" ("userId", lower("title"))
  WHERE "isActive" = TRUE;

CREATE UNIQUE INDEX IF NOT EXISTS application_artifacts_one_primary_per_application_uq
  ON "application_artifacts" ("applicationId")
  WHERE "isPrimary" = TRUE;

CREATE UNIQUE INDEX IF NOT EXISTS cover_letter_versions_one_final_per_letter_uq
  ON "cover_letter_versions" ("coverLetterId")
  WHERE "isFinal" = TRUE;

CREATE UNIQUE INDEX IF NOT EXISTS prompt_versions_one_active_per_template_uq
  ON "prompt_versions" ("templateId")
  WHERE "isActive" = TRUE;

CREATE UNIQUE INDEX IF NOT EXISTS payment_methods_one_default_per_user_uq
  ON "payment_methods" ("userId")
  WHERE "isDefault" = TRUE AND status = 'ACTIVE';

CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_one_active_per_user_uq
  ON "subscriptions" ("userId")
  WHERE status IN ('TRIALING', 'ACTIVE', 'PAST_DUE');

CREATE UNIQUE INDEX IF NOT EXISTS note_folders_one_root_name_per_user_uq
  ON "note_folders" ("userId", lower("name"))
  WHERE "parentFolderId" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS memberships_one_owner_per_tenant_uq
  ON "memberships" ("tenantId")
  WHERE role = 'OWNER' AND status = 'ACTIVE';

-- now() is not IMMUTABLE, so active-verification uniqueness uses a trigger.
CREATE OR REPLACE FUNCTION verification_identifier_active_uq_fn()
RETURNS trigger AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "verifications"
    WHERE identifier = NEW.identifier
      AND value = NEW.value
      AND "expiresAt" > now()
      AND id <> NEW.id
  ) THEN
    RAISE EXCEPTION 'duplicate active verification for identifier and value'
      USING ERRCODE = 'unique_violation';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS verification_identifier_active_uq_trg ON "verifications";
CREATE TRIGGER verification_identifier_active_uq_trg
  BEFORE INSERT OR UPDATE OF identifier, value, "expiresAt" ON "verifications"
  FOR EACH ROW EXECUTE FUNCTION verification_identifier_active_uq_fn();

-- Full-text and trigram indexes for search-heavy fields.
CREATE INDEX IF NOT EXISTS notes_search_gin_idx
  ON "notes" USING gin (to_tsvector('english', coalesce("title", '') || ' ' || coalesce(content, '')));

CREATE INDEX IF NOT EXISTS notes_title_trgm_idx
  ON "notes" USING gin (lower("title") gin_trgm_ops);

CREATE INDEX IF NOT EXISTS applications_title_trgm_idx
  ON "applications" USING gin (lower("title") gin_trgm_ops);

CREATE INDEX IF NOT EXISTS applications_description_trgm_idx
  ON "applications" USING gin (description gin_trgm_ops);

CREATE INDEX IF NOT EXISTS companies_name_trgm_idx
  ON "companies" USING gin (lower(name) gin_trgm_ops);

CREATE INDEX IF NOT EXISTS dsa_problems_title_trgm_idx
  ON "dsa_problems" USING gin (lower("title") gin_trgm_ops);

CREATE INDEX IF NOT EXISTS interview_questions_prompt_gin_idx
  ON "interview_questions" USING gin (to_tsvector('english', prompt));

-- Built-in ATS resume templates. Re-applying this file refreshes their readable
-- metadata and preserves generated IDs and every resume that references them.
INSERT INTO "resume_templates" ("id", "key", "name", "category", "config", "isActive", "isPremium", "updatedAt")
VALUES
  (
    '11111111-1111-4111-8111-111111111111',
    'standard',
    'Standard ATS',
    'ATS',
    '{"density":"comfortable","accent":"#3f46c9","fontFamily":"Helvetica","showRule":true}'::jsonb,
    TRUE,
    FALSE,
    now()
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'compact',
    'Compact ATS',
    'ATS',
    '{"density":"compact","accent":"#334155","fontFamily":"Helvetica","showRule":true}'::jsonb,
    TRUE,
    FALSE,
    now()
  )
ON CONFLICT ("key") DO UPDATE
SET
  "name" = EXCLUDED."name",
  "category" = EXCLUDED."category",
  "config" = EXCLUDED."config",
  "isActive" = TRUE,
  "isPremium" = FALSE,
  "updatedAt" = now();

-- Curated interview question sets. These rows are global and public: tenant and
-- user ownership stay NULL so that every workspace reads the same catalogue.
-- Re-applying this file refreshes metadata and ordering by fixed ID; user
-- sessions and answers are never modified.
INSERT INTO "question_sets" ("id", "tenantId", "userId", "name", "roleName", "category", "isPublic", "isCustom", "updatedAt")
VALUES
  ('a0000001-0001-4001-8001-000000000001', NULL, NULL, 'Behavioral core', 'Any role', 'Behavioral', TRUE, FALSE, now()),
  ('a0000002-0002-4002-8002-000000000002', NULL, NULL, 'Frontend engineer', 'Frontend Engineer', 'Technical', TRUE, FALSE, now()),
  ('a0000003-0003-4003-8003-000000000003', NULL, NULL, 'Backend engineer', 'Backend Engineer', 'Technical', TRUE, FALSE, now())
ON CONFLICT ("id") DO UPDATE
SET
  "tenantId" = NULL,
  "userId" = NULL,
  "name" = EXCLUDED."name",
  "roleName" = EXCLUDED."roleName",
  "category" = EXCLUDED."category",
  "isPublic" = TRUE,
  "isCustom" = FALSE,
  "updatedAt" = now();

INSERT INTO "interview_questions" ("id", "tenantId", "questionSetId", "userId", "prompt", "category", "difficulty", "tags", "isActive", "updatedAt")
VALUES
  ('b0000001-0001-4001-8001-000000000001', NULL, 'a0000001-0001-4001-8001-000000000001', NULL, 'Tell me about a time you had to learn something quickly to solve a problem.', 'Learning', 'MEDIUM'::"InterviewDifficulty", '["learning", "adaptability"]'::jsonb, TRUE, now()),
  ('b0000002-0002-4002-8002-000000000002', NULL, 'a0000001-0001-4001-8001-000000000001', NULL, 'Describe a situation where you disagreed with a teammate. How did you handle it?', 'Collaboration', 'MEDIUM'::"InterviewDifficulty", '["collaboration", "conflict"]'::jsonb, TRUE, now()),
  ('b0000003-0003-4003-8003-000000000003', NULL, 'a0000001-0001-4001-8001-000000000001', NULL, 'Tell me about a project where you had to prioritise competing requests.', 'Prioritisation', 'HARD'::"InterviewDifficulty", '["prioritisation", "ownership"]'::jsonb, TRUE, now()),
  ('b0000004-0004-4004-8004-000000000004', NULL, 'a0000001-0001-4001-8001-000000000001', NULL, 'Give an example of a mistake you made and what you changed afterwards.', 'Accountability', 'EASY'::"InterviewDifficulty", '["accountability", "growth"]'::jsonb, TRUE, now()),
  ('b0000005-0005-4005-8005-000000000005', NULL, 'a0000002-0002-4002-8002-000000000002', NULL, 'Walk through how you would debug a form that loses input state on every keystroke.', 'React', 'MEDIUM'::"InterviewDifficulty", '["react", "debugging"]'::jsonb, TRUE, now()),
  ('b0000006-0006-4006-8006-000000000006', NULL, 'a0000002-0002-4002-8002-000000000002', NULL, 'How would you decide between client-side and server-side rendering for a new page?', 'Architecture', 'HARD'::"InterviewDifficulty", '["architecture", "rendering"]'::jsonb, TRUE, now()),
  ('b0000007-0007-4007-8007-000000000007', NULL, 'a0000002-0002-4002-8002-000000000002', NULL, 'How would you keep a large component tree responsive when a global filter changes?', 'Performance', 'HARD'::"InterviewDifficulty", '["performance", "state"]'::jsonb, TRUE, now()),
  ('b0000008-0008-4008-8008-000000000008', NULL, 'a0000002-0002-4002-8002-000000000002', NULL, 'Describe how you would make a data table accessible for keyboard and screen-reader users.', 'Accessibility', 'MEDIUM'::"InterviewDifficulty", '["accessibility", "testing"]'::jsonb, TRUE, now()),
  ('b0000009-0009-4009-8009-000000000009', NULL, 'a0000003-0003-4003-8003-000000000003', NULL, 'Design an idempotent API endpoint for creating orders. What would you store and why?', 'API Design', 'HARD'::"InterviewDifficulty", '["api", "idempotency"]'::jsonb, TRUE, now()),
  ('b0000010-0010-4010-8010-000000000010', NULL, 'a0000003-0003-4003-8003-000000000003', NULL, 'How would you investigate a sudden increase in p95 latency for one endpoint?', 'Observability', 'MEDIUM'::"InterviewDifficulty", '["monitoring", "latency"]'::jsonb, TRUE, now()),
  ('b0000011-0011-4011-8011-000000000011', NULL, 'a0000003-0003-4003-8003-000000000003', NULL, 'When would you use a database transaction instead of a saga-style workflow?', 'Data', 'HARD'::"InterviewDifficulty", '["transactions", "consistency"]'::jsonb, TRUE, now()),
  ('b0000012-0012-4012-8012-000000000012', NULL, 'a0000003-0003-4003-8003-000000000003', NULL, 'Describe how you would migrate a heavily used table without downtime.', 'Migrations', 'MEDIUM'::"InterviewDifficulty", '["migrations", "availability"]'::jsonb, TRUE, now())
ON CONFLICT ("id") DO UPDATE
SET
  "tenantId" = NULL,
  "questionSetId" = EXCLUDED."questionSetId",
  "userId" = NULL,
  "prompt" = EXCLUDED."prompt",
  "category" = EXCLUDED."category",
  "difficulty" = EXCLUDED."difficulty",
  "tags" = EXCLUDED."tags",
  "isActive" = TRUE,
  "updatedAt" = now();

INSERT INTO "question_set_items" ("questionSetId", "questionId", "sortOrder")
VALUES
  ('a0000001-0001-4001-8001-000000000001', 'b0000001-0001-4001-8001-000000000001', 0),
  ('a0000001-0001-4001-8001-000000000001', 'b0000002-0002-4002-8002-000000000002', 1),
  ('a0000001-0001-4001-8001-000000000001', 'b0000003-0003-4003-8003-000000000003', 2),
  ('a0000001-0001-4001-8001-000000000001', 'b0000004-0004-4004-8004-000000000004', 3),
  ('a0000002-0002-4002-8002-000000000002', 'b0000005-0005-4005-8005-000000000005', 0),
  ('a0000002-0002-4002-8002-000000000002', 'b0000006-0006-4006-8006-000000000006', 1),
  ('a0000002-0002-4002-8002-000000000002', 'b0000007-0007-4007-8007-000000000007', 2),
  ('a0000002-0002-4002-8002-000000000002', 'b0000008-0008-4008-8008-000000000008', 3),
  ('a0000003-0003-4003-8003-000000000003', 'b0000009-0009-4009-8009-000000000009', 0),
  ('a0000003-0003-4003-8003-000000000003', 'b0000010-0010-4010-8010-000000000010', 1),
  ('a0000003-0003-4003-8003-000000000003', 'b0000011-0011-4011-8011-000000000011', 2),
  ('a0000003-0003-4003-8003-000000000003', 'b0000012-0012-4012-8012-000000000012', 3)
ON CONFLICT ("questionSetId", "questionId") DO UPDATE
SET "sortOrder" = EXCLUDED."sortOrder";

-- Curated DSA topic catalogue. These rows are global: they have no tenant or user
-- owner. Re-applying this file refreshes names and ordering by fixed ID without
-- touching user-owned problems, attempts, or revision schedules.
INSERT INTO "dsa_topics" ("id", "key", "name", "description", "sortOrder", "updatedAt")
VALUES
  ('c0000001-0001-4001-8001-000000000001', 'arrays', 'Arrays', 'Index-based access, in-place updates, and prefix techniques.', 0, now()),
  ('c0000002-0002-4002-8002-000000000002', 'strings', 'Strings', 'Character scanning, parsing, and substring problems.', 1, now()),
  ('c0000003-0003-4003-8003-000000000003', 'trees', 'Trees', 'Binary trees, BSTs, and traversal patterns.', 2, now()),
  ('c0000004-0004-4004-8004-000000000004', 'graphs', 'Graphs', 'Traversal, shortest paths, and connectivity.', 3, now()),
  ('c0000005-0005-4005-8005-000000000005', 'dynamic-programming', 'Dynamic programming', 'Overlapping subproblems and state transitions.', 4, now()),
  ('c0000006-0006-4006-8006-000000000006', 'greedy', 'Greedy', 'Locally optimal choices with a provable global result.', 5, now()),
  ('c0000007-0007-4007-8007-000000000007', 'two-pointers', 'Two pointers', 'Opposite or same-direction pointer movement.', 6, now()),
  ('c0000008-0008-4008-8008-000000000008', 'sliding-window', 'Sliding window', 'Bounded windows over arrays and strings.', 7, now()),
  ('c0000009-0009-4009-8009-000000000009', 'binary-search', 'Binary search', 'Monotonic predicates and sorted search spaces.', 8, now()),
  ('c0000010-0010-4010-8010-000000000010', 'stack-queue', 'Stack and queue', 'LIFO and FIFO structures, including monotonic stacks.', 9, now()),
  ('c0000011-0011-4011-8011-000000000011', 'sorting', 'Sorting', 'Comparison sorts, counting sorts, and order statistics.', 10, now()),
  ('c0000012-0012-4012-8012-000000000012', 'backtracking', 'Backtracking', 'Search with pruning, including subsets and permutations.', 11, now())
ON CONFLICT ("id") DO UPDATE
SET
  "key" = EXCLUDED."key",
  "name" = EXCLUDED."name",
  "description" = EXCLUDED."description",
  "sortOrder" = EXCLUDED."sortOrder",
  "updatedAt" = now();
