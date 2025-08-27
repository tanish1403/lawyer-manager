-- AlterTable
ALTER TABLE "Case" ADD COLUMN     "caseCustomFields" JSONB,
ADD COLUMN     "caseFormTemplate" TEXT;

-- CreateTable
CREATE TABLE "IntakeFormTemplate" (
    "templateId" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "fields" JSONB NOT NULL,
    "category" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IntakeFormTemplate_pkey" PRIMARY KEY ("templateId")
);
