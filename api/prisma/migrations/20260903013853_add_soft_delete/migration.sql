-- DropIndex
DROP INDEX "documents_status_category_year_idx";

-- DropIndex
DROP INDEX "pages_status_order_idx";

-- DropIndex
DROP INDEX "posts_status_publishedAt_idx";

-- DropIndex
DROP INDEX "products_status_type_order_idx";

-- AlterTable
ALTER TABLE "documents" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "deletedById" TEXT;

-- AlterTable
ALTER TABLE "pages" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "deletedById" TEXT;

-- AlterTable
ALTER TABLE "posts" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "deletedById" TEXT;

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "deletedById" TEXT;

-- CreateIndex
CREATE INDEX "documents_status_category_year_deletedAt_idx" ON "documents"("status", "category", "year", "deletedAt");

-- CreateIndex
CREATE INDEX "pages_status_order_deletedAt_idx" ON "pages"("status", "order", "deletedAt");

-- CreateIndex
CREATE INDEX "posts_status_publishedAt_deletedAt_idx" ON "posts"("status", "publishedAt", "deletedAt");

-- CreateIndex
CREATE INDEX "products_status_type_order_deletedAt_idx" ON "products"("status", "type", "order", "deletedAt");
