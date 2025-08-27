/*
  Warnings:

  - A unique constraint covering the columns `[email]` on the table `LawFirm` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "LawFirm_email_key" ON "LawFirm"("email");
