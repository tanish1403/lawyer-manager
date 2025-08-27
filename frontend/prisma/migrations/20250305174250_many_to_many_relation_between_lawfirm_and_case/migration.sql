-- CreateTable
CREATE TABLE "CaseLawFirmRelation" (
    "caseId" INTEGER NOT NULL,
    "lawFirmId" INTEGER NOT NULL,

    CONSTRAINT "CaseLawFirmRelation_pkey" PRIMARY KEY ("caseId","lawFirmId")
);

-- AddForeignKey
ALTER TABLE "CaseLawFirmRelation" ADD CONSTRAINT "CaseLawFirmRelation_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("caseId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaseLawFirmRelation" ADD CONSTRAINT "CaseLawFirmRelation_lawFirmId_fkey" FOREIGN KEY ("lawFirmId") REFERENCES "LawFirm"("lawFirmId") ON DELETE RESTRICT ON UPDATE CASCADE;
