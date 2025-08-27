-- DropForeignKey
ALTER TABLE "Lawyer" DROP CONSTRAINT "Lawyer_lawFirmId_fkey";

-- AlterTable
ALTER TABLE "Lawyer" ALTER COLUMN "lawFirmId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "Lawyer" ADD CONSTRAINT "Lawyer_lawFirmId_fkey" FOREIGN KEY ("lawFirmId") REFERENCES "LawFirm"("lawFirmId") ON DELETE SET NULL ON UPDATE CASCADE;
