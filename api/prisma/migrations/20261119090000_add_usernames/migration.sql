-- Add a separate login identifier while preserving each account's existing email.
ALTER TABLE "users" ADD COLUMN "username" VARCHAR(32);

-- Backfill existing accounts from the local part of their email. If two accounts
-- produce the same username, append a numeric suffix in stable ID order.
DO $$
DECLARE
    akun RECORD;
    basis TEXT;
    calon TEXT;
    akhiran INTEGER;
BEGIN
    FOR akun IN SELECT "id", "email" FROM "users" ORDER BY "id" LOOP
        basis := lower(split_part(coalesce(akun."email", ''), '@', 1));
        basis := regexp_replace(basis, '[^a-z0-9._-]', '', 'g');
        basis := regexp_replace(basis, '^[._-]+|[._-]+$', '', 'g');

        IF basis = '' THEN
            basis := 'user';
        END IF;

        basis := left(basis, 32);
        IF length(basis) < 3 THEN
            basis := 'user' || basis;
        END IF;

        calon := basis;
        akhiran := 1;
        WHILE EXISTS (SELECT 1 FROM "users" WHERE "username" = calon) LOOP
            akhiran := akhiran + 1;
            calon := left(basis, 31 - length(akhiran::TEXT)) || '-' || akhiran::TEXT;
        END LOOP;

        UPDATE "users" SET "username" = calon WHERE "id" = akun."id";
    END LOOP;
END $$;

ALTER TABLE "users" ALTER COLUMN "username" SET NOT NULL;
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");
