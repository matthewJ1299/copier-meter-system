-- AlterTable: make role_id required (data already backfilled via data migration), then drop role column
ALTER TABLE "users" ALTER COLUMN "role_id" SET NOT NULL;

-- DropColumn
ALTER TABLE "users" DROP COLUMN "role";

-- DropEnum
DROP TYPE "Role";
