-- Give active non-menu pages a one-based sequence within each sibling list.
WITH ranked AS (
  SELECT
    page."id",
    ROW_NUMBER() OVER (
      PARTITION BY page."parentId"
      ORDER BY page."order", LOWER(page."title"), page."createdAt", page."id"
    ) AS next_order
  FROM "pages" AS page
  WHERE page."deletedAt" IS NULL
    AND page."isMenuGroup" = FALSE
    AND NOT EXISTS (
      SELECT 1
      FROM "pages" AS parent
      WHERE parent."id" = page."parentId"
        AND parent."isMenuGroup" = TRUE
    )
)
UPDATE "pages" AS page
SET "order" = ranked.next_order::INTEGER
FROM ranked
WHERE page."id" = ranked."id";

-- Sequence menu groups independently for each header position.
WITH ranked AS (
  SELECT
    page."id",
    ROW_NUMBER() OVER (
      PARTITION BY page."headerPosition"
      ORDER BY page."order", LOWER(page."title"), page."createdAt", page."id"
    ) AS next_order
  FROM "pages" AS page
  WHERE page."deletedAt" IS NULL
    AND page."isMenuGroup" = TRUE
)
UPDATE "pages" AS page
SET "order" = ranked.next_order::INTEGER
FROM ranked
WHERE page."id" = ranked."id";

-- Page children and static links share one sequence inside each menu group.
WITH menu_items AS (
  SELECT
    child."id" AS item_id,
    child."parentId" AS group_id,
    'page'::TEXT AS item_type,
    child."order" AS current_order,
    child."title" AS item_label,
    child."createdAt" AS created_at
  FROM "pages" AS child
  INNER JOIN "pages" AS parent ON parent."id" = child."parentId"
  WHERE child."deletedAt" IS NULL
    AND child."isMenuGroup" = FALSE
    AND parent."deletedAt" IS NULL
    AND parent."isMenuGroup" = TRUE

  UNION ALL

  SELECT
    link."id" AS item_id,
    link."groupId" AS group_id,
    'link'::TEXT AS item_type,
    link."order" AS current_order,
    COALESCE(
      link."label",
      CASE link."key"::TEXT
        WHEN 'PRODUCT_TABUNGAN' THEN 'Tabungan'
        WHEN 'PRODUCT_DEPOSITO' THEN 'Deposito'
        WHEN 'PRODUCT_KREDIT' THEN 'Kredit'
        WHEN 'ARTIKEL' THEN 'Artikel'
        WHEN 'LAPORAN' THEN 'Laporan'
      END
    ) AS item_label,
    link."createdAt" AS created_at
  FROM "page_static_menu_links" AS link
  INNER JOIN "pages" AS parent ON parent."id" = link."groupId"
  WHERE parent."deletedAt" IS NULL
    AND parent."isMenuGroup" = TRUE
), ranked AS (
  SELECT
    item_id,
    item_type,
    ROW_NUMBER() OVER (
      PARTITION BY group_id
      ORDER BY current_order, LOWER(item_label), created_at, item_id
    ) AS next_order
  FROM menu_items
), updated_pages AS (
  UPDATE "pages" AS page
  SET "order" = ranked.next_order::INTEGER
  FROM ranked
  WHERE ranked.item_type = 'page'
    AND page."id" = ranked.item_id
  RETURNING page."id"
), updated_links AS (
  UPDATE "page_static_menu_links" AS link
  SET "order" = ranked.next_order::INTEGER
  FROM ranked
  WHERE ranked.item_type = 'link'
    AND link."id" = ranked.item_id
  RETURNING link."id"
)
SELECT (SELECT COUNT(*) FROM updated_pages), (SELECT COUNT(*) FROM updated_links);

ALTER TABLE "pages" ALTER COLUMN "order" SET DEFAULT 1;
ALTER TABLE "page_static_menu_links" ALTER COLUMN "order" SET DEFAULT 1;
