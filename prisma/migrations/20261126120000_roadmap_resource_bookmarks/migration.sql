-- Allow roadmap resources to represent private user bookmarks in addition to
-- global curated resources. Bookmarks carry a 1-5 personal rating; curated rows
-- keep owner fields NULL and isBookmark FALSE.
ALTER TABLE "roadmap_resources"
  ADD COLUMN "tenantId" UUID,
  ADD COLUMN "userId" UUID,
  ADD COLUMN "rating" INTEGER,
  ADD COLUMN "isBookmark" BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE "roadmap_resources"
  ADD CONSTRAINT "roadmap_resources_tenant_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "roadmap_resources"
  ADD CONSTRAINT "roadmap_resources_user_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "roadmap_resources"
  ADD CONSTRAINT "roadmap_resources_rating_chk"
  CHECK ("rating" IS NULL OR ("rating" >= 1 AND "rating" <= 5));

ALTER TABLE "roadmap_resources"
  ADD CONSTRAINT "roadmap_resources_bookmark_owner_chk"
  CHECK (NOT "isBookmark" OR ("tenantId" IS NOT NULL AND "userId" IS NOT NULL AND "rating" IS NOT NULL));

CREATE INDEX "roadmap_resources_tenant_idx" ON "roadmap_resources"("tenantId");
CREATE INDEX "roadmap_resources_user_idx" ON "roadmap_resources"("userId");
CREATE INDEX "roadmap_resources_is_bookmark_idx" ON "roadmap_resources"("isBookmark");
