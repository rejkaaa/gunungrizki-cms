-- CreateTable
CREATE TABLE "sliders" (
    "id" TEXT NOT NULL,
    "title" TEXT,
    "subtitle" TEXT,
    "linkUrl" TEXT,
    "linkText" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "imageId" TEXT NOT NULL,

    CONSTRAINT "sliders_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sliders_isActive_order_idx" ON "sliders"("isActive", "order");

-- AddForeignKey
ALTER TABLE "sliders" ADD CONSTRAINT "sliders_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "media"("id") ON DELETE CASCADE ON UPDATE CASCADE;
