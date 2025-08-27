-- CreateTable
CREATE TABLE "CaseOrganizationRelation" (
    "caseId" INTEGER NOT NULL,
    "organizationId" TEXT NOT NULL,

    CONSTRAINT "CaseOrganizationRelation_pkey" PRIMARY KEY ("caseId","organizationId")
);

-- AddForeignKey
ALTER TABLE "CaseOrganizationRelation" ADD CONSTRAINT "CaseOrganizationRelation_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("caseId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaseOrganizationRelation" ADD CONSTRAINT "CaseOrganizationRelation_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
