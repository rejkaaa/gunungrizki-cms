-- Baris spesifikasi bebas, tabel tingkat bunga, dan pengaturan kalkulator per produk.
-- Hanya menambah kolom/tabel; data produk yang ada tidak diubah. Semua produk lama tanpa kalkulator.
CREATE TYPE "ProductCalcMethod" AS ENUM ('TABUNGAN_MAJEMUK', 'DEPOSITO_SEDERHANA', 'KREDIT_FLAT', 'KREDIT_ANUITAS', 'KREDIT_FLAT_ANUITAS');
CREATE TYPE "ProductRateUnit" AS ENUM ('PER_TAHUN', 'PER_BULAN');
CREATE TYPE "ProductRateKind" AS ENUM ('TENOR', 'SALDO');

ALTER TABLE "products"
  ADD COLUMN "calcMethod" "ProductCalcMethod",
  ADD COLUMN "rateUnit" "ProductRateUnit",
  ADD COLUMN "rateKind" "ProductRateKind",
  ADD COLUMN "amountMax" DECIMAL(15,2),
  ADD COLUMN "amountStep" DECIMAL(15,2),
  ADD COLUMN "amountDefault" DECIMAL(15,2),
  ADD COLUMN "monthlyMin" DECIMAL(15,2),
  ADD COLUMN "monthlyStep" DECIMAL(15,2),
  ADD COLUMN "taxRate" DECIMAL(5,2),
  ADD COLUMN "taxThreshold" DECIMAL(15,2),
  ADD COLUMN "provisionRate" DECIMAL(5,2),
  ADD COLUMN "insuranceRate" DECIMAL(5,2);

CREATE TABLE "product_specs" (
  "id" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "value" TEXT NOT NULL,
  "order" INTEGER NOT NULL DEFAULT 0,
  "productId" TEXT NOT NULL,
  CONSTRAINT "product_specs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "product_rates" (
  "id" TEXT NOT NULL,
  "fromValue" DECIMAL(15,2) NOT NULL,
  "toValue" DECIMAL(15,2),
  "rate" DECIMAL(5,2) NOT NULL,
  "order" INTEGER NOT NULL DEFAULT 0,
  "productId" TEXT NOT NULL,
  CONSTRAINT "product_rates_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "product_specs_productId_order_idx" ON "product_specs"("productId", "order");
CREATE INDEX "product_rates_productId_order_idx" ON "product_rates"("productId", "order");

ALTER TABLE "product_specs"
  ADD CONSTRAINT "product_specs_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "products"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "product_rates"
  ADD CONSTRAINT "product_rates_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "products"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
