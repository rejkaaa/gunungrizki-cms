CREATE TYPE "StaticMenuLinkKey" AS ENUM (
  'PRODUCT_TABUNGAN',
  'PRODUCT_DEPOSITO',
  'PRODUCT_KREDIT',
  'ARTIKEL',
  'LAPORAN'
);

CREATE TABLE "page_static_menu_links" (
  "id" TEXT NOT NULL,
  "key" "StaticMenuLinkKey" NOT NULL,
  "label" TEXT,
  "order" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "groupId" TEXT NOT NULL,
  CONSTRAINT "page_static_menu_links_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "page_static_menu_links_key_key"
  ON "page_static_menu_links"("key");

CREATE INDEX "page_static_menu_links_groupId_order_idx"
  ON "page_static_menu_links"("groupId", "order");

ALTER TABLE "page_static_menu_links"
  ADD CONSTRAINT "page_static_menu_links_groupId_fkey"
  FOREIGN KEY ("groupId") REFERENCES "pages"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
