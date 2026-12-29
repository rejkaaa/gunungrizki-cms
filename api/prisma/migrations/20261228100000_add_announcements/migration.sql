-- pengumuman situs: pop-up sekali + ikon lonceng
CREATE TYPE "AnnouncementLevel" AS ENUM ('CRITICAL', 'IMPORTANT', 'INFO');

CREATE TABLE "announcements" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "body" TEXT,
    "level" "AnnouncementLevel" NOT NULL DEFAULT 'INFO',
    "showPopup" BOOLEAN NOT NULL DEFAULT false,
    "linkUrl" TEXT,
    "linkText" TEXT,
    "imageAlt" TEXT,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "imageId" TEXT,

    CONSTRAINT "announcements_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "announcements_isActive_startsAt_endsAt_idx" ON "announcements"("isActive", "startsAt", "endsAt");

ALTER TABLE "announcements" ADD CONSTRAINT "announcements_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;
