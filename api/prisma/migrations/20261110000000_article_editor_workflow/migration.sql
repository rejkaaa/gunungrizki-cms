-- Additive article workflow and shared asset metadata migration.
-- Existing articles and media are retained as-is.

ALTER TABLE "media"
  ADD COLUMN "title" TEXT,
  ADD COLUMN "caption" TEXT,
  ADD COLUMN "credit" TEXT,
  ADD COLUMN "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

ALTER TABLE "post_revisions"
  ADD COLUMN "snapshot" JSONB;

CREATE TABLE "post_working_drafts" (
  "id" TEXT NOT NULL,
  "postId" TEXT NOT NULL,
  "title" TEXT NOT NULL DEFAULT '',
  "slug" TEXT NOT NULL DEFAULT '',
  "excerpt" TEXT,
  "content" TEXT NOT NULL DEFAULT '',
  "metaTitle" TEXT,
  "metaDescription" TEXT,
  "scheduledAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedById" TEXT,
  "categoryId" TEXT,
  "featuredImageId" TEXT,
  "ogImageId" TEXT,

  CONSTRAINT "post_working_drafts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "post_working_drafts_postId_key"
  ON "post_working_drafts"("postId");
CREATE INDEX "post_working_drafts_scheduledAt_idx"
  ON "post_working_drafts"("scheduledAt");

CREATE TABLE "post_working_draft_media" (
  "draftId" TEXT NOT NULL,
  "mediaId" TEXT NOT NULL,
  "order" INTEGER NOT NULL DEFAULT 0,

  CONSTRAINT "post_working_draft_media_pkey" PRIMARY KEY ("draftId", "mediaId")
);

ALTER TABLE "post_working_drafts"
  ADD CONSTRAINT "post_working_drafts_postId_fkey"
  FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "post_working_drafts_updatedById_fkey"
  FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "post_working_drafts_categoryId_fkey"
  FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "post_working_drafts_featuredImageId_fkey"
  FOREIGN KEY ("featuredImageId") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "post_working_drafts_ogImageId_fkey"
  FOREIGN KEY ("ogImageId") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "post_working_draft_media"
  ADD CONSTRAINT "post_working_draft_media_draftId_fkey"
  FOREIGN KEY ("draftId") REFERENCES "post_working_drafts"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "post_working_draft_media_mediaId_fkey"
  FOREIGN KEY ("mediaId") REFERENCES "media"("id") ON DELETE CASCADE ON UPDATE CASCADE;
