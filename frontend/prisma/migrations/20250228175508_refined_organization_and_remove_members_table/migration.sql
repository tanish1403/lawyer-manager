/*
  Warnings:

  - You are about to drop the `member` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "member" DROP CONSTRAINT "member_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "member" DROP CONSTRAINT "member_userId_fkey";

-- AlterTable
ALTER TABLE "invitation" ADD COLUMN     "lawFirmAddress" TEXT,
ADD COLUMN     "lawFirmId" INTEGER,
ADD COLUMN     "lawFirmName" TEXT,
ADD COLUMN     "lawFirmPhone" TEXT;

-- DropTable
DROP TABLE "member";

-- AddForeignKey
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_lawFirmId_fkey" FOREIGN KEY ("lawFirmId") REFERENCES "LawFirm"("lawFirmId") ON DELETE SET NULL ON UPDATE CASCADE;
