CREATE TABLE "page_external_menu_links" (
  "id" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "href" TEXT NOT NULL,
  "order" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "groupId" TEXT NOT NULL,
  CONSTRAINT "page_external_menu_links_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "page_external_menu_links_groupId_order_idx"
  ON "page_external_menu_links"("groupId", "order");

ALTER TABLE "page_external_menu_links"
  ADD CONSTRAINT "page_external_menu_links_groupId_fkey"
  FOREIGN KEY ("groupId") REFERENCES "pages"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
