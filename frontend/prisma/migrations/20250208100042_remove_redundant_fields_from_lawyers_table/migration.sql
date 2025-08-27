/*
  Warnings:

  - You are about to drop the column `designation` on the `Lawyer` table. All the data in the column will be lost.
  - You are about to drop the column `email` on the `Lawyer` table. All the data in the column will be lost.
  - You are about to drop the column `firstName` on the `Lawyer` table. All the data in the column will be lost.
  - You are about to drop the column `lastName` on the `Lawyer` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "Lawyer_email_key";

-- AlterTable
ALTER TABLE "Lawyer" DROP COLUMN "designation",
DROP COLUMN "email",
DROP COLUMN "firstName",
DROP COLUMN "lastName";
