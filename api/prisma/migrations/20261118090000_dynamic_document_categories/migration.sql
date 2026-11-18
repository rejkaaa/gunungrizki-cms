-- Turn the fixed document category enum into editable records without
-- changing document IDs, metadata, or stored PDF files.
CREATE TABLE "document_categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "document_categories_pkey" PRIMARY KEY ("id")
);

INSERT INTO "document_categories" ("id", "name", "slug", "order", "updatedAt")
VALUES
    ('20000000-0000-4000-8000-000000000001', 'Laporan Tahunan', 'laporan-tahunan', 0, CURRENT_TIMESTAMP),
    ('20000000-0000-4000-8000-000000000002', 'Laporan Keuangan', 'laporan-keuangan', 1, CURRENT_TIMESTAMP),
    ('20000000-0000-4000-8000-000000000003', 'Tata Kelola Perusahaan', 'gcg', 2, CURRENT_TIMESTAMP),
    ('20000000-0000-4000-8000-000000000004', 'Laporan Keberlanjutan', 'keberlanjutan', 3, CURRENT_TIMESTAMP),
    ('20000000-0000-4000-8000-000000000005', 'Piagam Audit Internal', 'piagam-audit-internal', 4, CURRENT_TIMESTAMP),
    ('20000000-0000-4000-8000-000000000006', 'Lainnya', 'lainnya', 5, CURRENT_TIMESTAMP);

ALTER TABLE "documents" ADD COLUMN "categoryId" TEXT;

UPDATE "documents"
SET "categoryId" = CASE "category"
    WHEN 'LAPORAN_TAHUNAN' THEN '20000000-0000-4000-8000-000000000001'
    WHEN 'LAPORAN_KEUANGAN' THEN '20000000-0000-4000-8000-000000000002'
    WHEN 'GCG' THEN '20000000-0000-4000-8000-000000000003'
    WHEN 'KEBERLANJUTAN' THEN '20000000-0000-4000-8000-000000000004'
    WHEN 'PIAGAM_AUDIT' THEN '20000000-0000-4000-8000-000000000005'
    WHEN 'LAINNYA' THEN '20000000-0000-4000-8000-000000000006'
END;

ALTER TABLE "documents" ALTER COLUMN "categoryId" SET NOT NULL;
DROP INDEX "documents_status_category_year_deletedAt_idx";
ALTER TABLE "documents" DROP COLUMN "category";
DROP TYPE "DocumentCategory";

CREATE UNIQUE INDEX "document_categories_name_key" ON "document_categories"("name");
CREATE UNIQUE INDEX "document_categories_slug_key" ON "document_categories"("slug");
CREATE INDEX "document_categories_order_name_idx" ON "document_categories"("order", "name");
CREATE INDEX "documents_categoryId_idx" ON "documents"("categoryId");
CREATE INDEX "documents_status_categoryId_year_deletedAt_idx" ON "documents"("status", "categoryId", "year", "deletedAt");

ALTER TABLE "documents" ADD CONSTRAINT "documents_categoryId_fkey"
    FOREIGN KEY ("categoryId") REFERENCES "document_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
