ALTER TABLE "page_static_menu_links"
  ALTER COLUMN "groupId" DROP NOT NULL,
  ADD COLUMN "headerPosition" "HeaderMenuPosition";

CREATE INDEX "page_static_menu_links_headerPosition_order_idx"
  ON "page_static_menu_links"("headerPosition", "order");

WITH default_links("key", "order", "headerPosition") AS (
  VALUES
    ('PRODUCT_TABUNGAN'::"StaticMenuLinkKey", 1, NULL::"HeaderMenuPosition"),
    ('PRODUCT_DEPOSITO'::"StaticMenuLinkKey", 2, NULL::"HeaderMenuPosition"),
    ('PRODUCT_KREDIT'::"StaticMenuLinkKey", 3, NULL::"HeaderMenuPosition"),
    (
      'ARTIKEL'::"StaticMenuLinkKey",
      COALESCE((
        SELECT MAX(page."order")
        FROM "pages" AS page
        WHERE page."isMenuGroup" = TRUE
          AND page."headerPosition" = 'AFTER_PRODUCTS'::"HeaderMenuPosition"
          AND page."deletedAt" IS NULL
      ), 0) + 1,
      'AFTER_PRODUCTS'::"HeaderMenuPosition"
    ),
    (
      'LAPORAN'::"StaticMenuLinkKey",
      COALESCE((
        SELECT MAX(page."order")
        FROM "pages" AS page
        WHERE page."isMenuGroup" = TRUE
          AND page."headerPosition" = 'AFTER_ARTICLES'::"HeaderMenuPosition"
          AND page."deletedAt" IS NULL
      ), 0) + 1,
      'AFTER_ARTICLES'::"HeaderMenuPosition"
    )
)
INSERT INTO "page_static_menu_links" (
  "id", "key", "label", "order", "createdAt", "updatedAt", "groupId", "headerPosition"
)
SELECT
  gen_random_uuid()::TEXT,
  defaults."key",
  NULL,
  defaults."order",
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  NULL,
  defaults."headerPosition"
FROM default_links AS defaults
ON CONFLICT ("key") DO NOTHING;
