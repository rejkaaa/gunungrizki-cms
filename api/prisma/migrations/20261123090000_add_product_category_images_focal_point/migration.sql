ALTER TABLE "product_categories"
  ADD COLUMN "imageId" TEXT,
  ADD COLUMN "imageFocalX" DOUBLE PRECISION NOT NULL DEFAULT 50,
  ADD COLUMN "imageFocalY" DOUBLE PRECISION NOT NULL DEFAULT 50;

CREATE INDEX "product_categories_imageId_idx"
  ON "product_categories"("imageId");

ALTER TABLE "product_categories"
  ADD CONSTRAINT "product_categories_imageId_fkey"
  FOREIGN KEY ("imageId") REFERENCES "media"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
