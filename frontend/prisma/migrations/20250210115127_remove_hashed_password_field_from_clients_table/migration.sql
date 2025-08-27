/*
  Warnings:

  - You are about to drop the column `hashedPassword` on the `Client` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Client" DROP COLUMN "hashedPassword";
