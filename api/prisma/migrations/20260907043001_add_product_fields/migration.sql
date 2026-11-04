-- Add structured product fields without replacing the existing products table.
ALTER TABLE "products"
  ADD COLUMN "interestRate" DECIMAL(5,2),
  ADD COLUMN "interestNote" TEXT,
  ADD COLUMN "minimumAmount" DECIMAL(15,2),
  ADD COLUMN "adminFee" DECIMAL(15,2),
  ADD COLUMN "tenorMonthsMin" INTEGER,
  ADD COLUMN "tenorMonthsMax" INTEGER;

CREATE TABLE "product_requirements" (
  "id" TEXT NOT NULL,
  "text" TEXT NOT NULL,
  "order" INTEGER NOT NULL DEFAULT 0,
  "productId" TEXT NOT NULL,
  CONSTRAINT "product_requirements_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "product_benefits" (
  "id" TEXT NOT NULL,
  "text" TEXT NOT NULL,
  "order" INTEGER NOT NULL DEFAULT 0,
  "productId" TEXT NOT NULL,
  CONSTRAINT "product_benefits_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "product_requirements_productId_idx"
  ON "product_requirements"("productId");

CREATE INDEX "product_benefits_productId_idx"
  ON "product_benefits"("productId");

ALTER TABLE "product_requirements"
  ADD CONSTRAINT "product_requirements_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "products"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "product_benefits"
  ADD CONSTRAINT "product_benefits_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "products"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
