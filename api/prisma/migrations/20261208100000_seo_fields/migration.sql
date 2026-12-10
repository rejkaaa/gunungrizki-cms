-- Halaman: gambar bagikan (OG)
ALTER TABLE "pages" ADD COLUMN "ogImageId" TEXT;
CREATE INDEX "pages_ogImageId_idx" ON "pages"("ogImageId");
ALTER TABLE "pages" ADD CONSTRAINT "pages_ogImageId_fkey"
  FOREIGN KEY ("ogImageId") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Kategori produk: SEO
ALTER TABLE "product_categories"
  ADD COLUMN "metaTitle" TEXT,
  ADD COLUMN "metaDescription" TEXT,
  ADD COLUMN "ogImageId" TEXT;
CREATE INDEX "product_categories_ogImageId_idx" ON "product_categories"("ogImageId");
ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_ogImageId_fkey"
  FOREIGN KEY ("ogImageId") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Pengaturan SEO situs (satu baris, id = 'default')
CREATE TABLE "site_settings" (
  "id" TEXT NOT NULL DEFAULT 'default',
  "defaultOgImageId" TEXT,
  "siteDescription" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "site_settings_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_defaultOgImageId_fkey"
  FOREIGN KEY ("defaultOgImageId") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;
