/*
  Warnings:

  - You are about to drop the column `make` on the `machines` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "machines" DROP COLUMN "make";

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'meter_user';
