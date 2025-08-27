/*
  Warnings:

  - You are about to drop the column `lawFirmId` on the `CalendarEvent` table. All the data in the column will be lost.
  - You are about to drop the `CaseOrganizationRelation` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[organizationId]` on the table `LawFirm` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `lawyerId` to the `CalendarEvent` table without a default value. This is not possible if the table is not empty.
  - Made the column `lawFirmId` on table `Lawyer` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "CalendarEvent" DROP CONSTRAINT "CalendarEvent_lawFirmId_fkey";

-- DropForeignKey
ALTER TABLE "CaseOrganizationRelation" DROP CONSTRAINT "CaseOrganizationRelation_caseId_fkey";

-- DropForeignKey
ALTER TABLE "CaseOrganizationRelation" DROP CONSTRAINT "CaseOrganizationRelation_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "Lawyer" DROP CONSTRAINT "Lawyer_lawFirmId_fkey";

-- DropIndex
DROP INDEX "CalendarEvent_lawFirmId_idx";

-- AlterTable
ALTER TABLE "CalendarEvent" DROP COLUMN "lawFirmId",
ADD COLUMN     "lawyerId" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "LawFirm" ADD COLUMN     "organizationId" TEXT;

-- AlterTable
ALTER TABLE "Lawyer" ALTER COLUMN "lawFirmId" SET NOT NULL;

-- DropTable
DROP TABLE "CaseOrganizationRelation";

-- CreateIndex
CREATE INDEX "CalendarEvent_lawyerId_idx" ON "CalendarEvent"("lawyerId");

-- CreateIndex
CREATE UNIQUE INDEX "LawFirm_organizationId_key" ON "LawFirm"("organizationId");

-- AddForeignKey
ALTER TABLE "LawFirm" ADD CONSTRAINT "LawFirm_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lawyer" ADD CONSTRAINT "Lawyer_lawFirmId_fkey" FOREIGN KEY ("lawFirmId") REFERENCES "LawFirm"("lawFirmId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalendarEvent" ADD CONSTRAINT "CalendarEvent_lawyerId_fkey" FOREIGN KEY ("lawyerId") REFERENCES "Lawyer"("lawyerId") ON DELETE RESTRICT ON UPDATE CASCADE;
