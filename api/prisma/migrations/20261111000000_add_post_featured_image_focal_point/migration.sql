-- Store focal alignment per article usage; keep all existing asset files and data.
ALTER TABLE "posts"
  ADD COLUMN "featuredImageFocalX" DOUBLE PRECISION NOT NULL DEFAULT 50,
  ADD COLUMN "featuredImageFocalY" DOUBLE PRECISION NOT NULL DEFAULT 50;

ALTER TABLE "post_working_drafts"
  ADD COLUMN "featuredImageFocalX" DOUBLE PRECISION NOT NULL DEFAULT 50,
  ADD COLUMN "featuredImageFocalY" DOUBLE PRECISION NOT NULL DEFAULT 50;
