ALTER TABLE "documents"
  ADD COLUMN "coverImageId" TEXT;

CREATE INDEX "documents_coverImageId_idx"
  ON "documents"("coverImageId");

ALTER TABLE "documents"
  ADD CONSTRAINT "documents_coverImageId_fkey"
  FOREIGN KEY ("coverImageId") REFERENCES "media"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
