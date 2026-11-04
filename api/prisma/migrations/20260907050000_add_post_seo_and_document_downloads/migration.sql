ALTER TABLE "posts"
  ADD COLUMN "metaTitle" TEXT,
  ADD COLUMN "metaDescription" TEXT,
  ADD COLUMN "ogImageId" TEXT;

ALTER TABLE "documents"
  ADD COLUMN "downloadCount" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "document_downloads" (
  "id" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ipHash" TEXT,
  "userAgent" TEXT,
  "documentId" TEXT NOT NULL,
  CONSTRAINT "document_downloads_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "document_downloads_documentId_createdAt_idx"
  ON "document_downloads"("documentId", "createdAt");

ALTER TABLE "posts"
  ADD CONSTRAINT "posts_ogImageId_fkey"
  FOREIGN KEY ("ogImageId") REFERENCES "media"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "document_downloads"
  ADD CONSTRAINT "document_downloads_documentId_fkey"
  FOREIGN KEY ("documentId") REFERENCES "documents"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
