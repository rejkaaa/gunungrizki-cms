-- Preserve the three existing product groups as editable categories.
CREATE TABLE "product_categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "specialType" "ProductType",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_categories_pkey" PRIMARY KEY ("id")
);

INSERT INTO "product_categories" ("id", "name", "slug", "order", "specialType", "updatedAt")
VALUES
    ('10000000-0000-4000-8000-000000000001', 'Tabungan', 'tabungan', 0, 'TABUNGAN', CURRENT_TIMESTAMP),
    ('10000000-0000-4000-8000-000000000002', 'Deposito', 'deposito', 1, 'DEPOSITO', CURRENT_TIMESTAMP),
    ('10000000-0000-4000-8000-000000000003', 'Kredit', 'kredit', 2, 'KREDIT', CURRENT_TIMESTAMP);

-- Category routes take precedence at /produk/{slug}; disambiguate the rare legacy
-- product whose slug is exactly one of the three fixed category slugs.
DO $$
DECLARE
    collision RECORD;
    candidate TEXT;
BEGIN
    FOR collision IN
        SELECT product."id", product."slug"
        FROM "products" AS product
        JOIN "product_categories" AS category ON category."slug" = product."slug"
    LOOP
        candidate := collision."slug" || '-produk-' || REPLACE(collision."id", '-', '');
        WHILE EXISTS (SELECT 1 FROM "products" WHERE "slug" = candidate) LOOP
            candidate := candidate || '-';
        END LOOP;
        UPDATE "products" SET "slug" = candidate WHERE "id" = collision."id";
    END LOOP;
END $$;

ALTER TABLE "products" ADD COLUMN "categoryId" TEXT;

UPDATE "products"
SET "categoryId" = CASE "type"
    WHEN 'TABUNGAN' THEN '10000000-0000-4000-8000-000000000001'
    WHEN 'DEPOSITO' THEN '10000000-0000-4000-8000-000000000002'
    WHEN 'KREDIT' THEN '10000000-0000-4000-8000-000000000003'
END;

ALTER TABLE "products" ALTER COLUMN "categoryId" SET NOT NULL;
ALTER TABLE "products" DROP COLUMN "type";

CREATE UNIQUE INDEX "product_categories_name_key" ON "product_categories"("name");
CREATE UNIQUE INDEX "product_categories_slug_key" ON "product_categories"("slug");
CREATE UNIQUE INDEX "product_categories_specialType_key" ON "product_categories"("specialType");
CREATE INDEX "product_categories_order_name_idx" ON "product_categories"("order", "name");
CREATE INDEX "products_categoryId_order_idx" ON "products"("categoryId", "order");

ALTER TABLE "products" ADD CONSTRAINT "products_categoryId_fkey"
    FOREIGN KEY ("categoryId") REFERENCES "product_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
