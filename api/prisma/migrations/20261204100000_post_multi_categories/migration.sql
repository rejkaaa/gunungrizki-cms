-- Preserve existing post and working-draft category assignments while
-- converting each relation to many-to-many.

CREATE TABLE "_PostCategories" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL
);

CREATE UNIQUE INDEX "_PostCategories_AB_unique" ON "_PostCategories"("A", "B");
CREATE INDEX "_PostCategories_B_index" ON "_PostCategories"("B");

ALTER TABLE "_PostCategories"
    ADD CONSTRAINT "_PostCategories_A_fkey"
    FOREIGN KEY ("A") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT "_PostCategories_B_fkey"
    FOREIGN KEY ("B") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "_PostCategories" ("A", "B")
SELECT "categoryId", "id" FROM "posts" WHERE "categoryId" IS NOT NULL;

CREATE TABLE "_PostWorkingDraftCategories" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL
);

CREATE UNIQUE INDEX "_PostWorkingDraftCategories_AB_unique"
    ON "_PostWorkingDraftCategories"("A", "B");
CREATE INDEX "_PostWorkingDraftCategories_B_index"
    ON "_PostWorkingDraftCategories"("B");

ALTER TABLE "_PostWorkingDraftCategories"
    ADD CONSTRAINT "_PostWorkingDraftCategories_A_fkey"
    FOREIGN KEY ("A") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT "_PostWorkingDraftCategories_B_fkey"
    FOREIGN KEY ("B") REFERENCES "post_working_drafts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "_PostWorkingDraftCategories" ("A", "B")
SELECT "categoryId", "id" FROM "post_working_drafts" WHERE "categoryId" IS NOT NULL;

ALTER TABLE "posts" DROP CONSTRAINT "posts_categoryId_fkey";
ALTER TABLE "posts" DROP COLUMN "categoryId";

ALTER TABLE "post_working_drafts" DROP CONSTRAINT "post_working_drafts_categoryId_fkey";
ALTER TABLE "post_working_drafts" DROP COLUMN "categoryId";
