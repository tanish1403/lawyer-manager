/*
  Warnings:

  - Added the required column `caseCreatedById` to the `Case` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Case" ADD COLUMN     "caseCreatedById" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "Case_caseCreatedById_idx" ON "Case"("caseCreatedById");

-- AddForeignKey
ALTER TABLE "Case" ADD CONSTRAINT "Case_caseCreatedById_fkey" FOREIGN KEY ("caseCreatedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
