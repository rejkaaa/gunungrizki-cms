-- noindex per artikel / halaman
ALTER TABLE "posts" ADD COLUMN "noindex" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "post_working_drafts" ADD COLUMN "noindex" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "pages" ADD COLUMN "noindex" BOOLEAN NOT NULL DEFAULT false;

-- Pengalihan (redirect) permanen, dibuat otomatis saat slug berubah atau manual
CREATE TABLE "redirects" (
  "id" TEXT NOT NULL,
  "fromPath" TEXT NOT NULL,
  "toPath" TEXT NOT NULL,
  "auto" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "redirects_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "redirects_fromPath_key" ON "redirects"("fromPath");
