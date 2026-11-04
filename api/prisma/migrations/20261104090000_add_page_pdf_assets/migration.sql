CREATE TABLE "page_assets" (
  "id" TEXT NOT NULL,
  "filename" TEXT NOT NULL,
  "storedName" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL DEFAULT 'application/pdf',
  "size" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "uploadedById" TEXT,
  CONSTRAINT "page_assets_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "page_assets_storedName_key"
  ON "page_assets"("storedName");

CREATE INDEX "page_assets_createdAt_idx"
  ON "page_assets"("createdAt");

ALTER TABLE "page_assets"
  ADD CONSTRAINT "page_assets_uploadedById_fkey"
  FOREIGN KEY ("uploadedById") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
