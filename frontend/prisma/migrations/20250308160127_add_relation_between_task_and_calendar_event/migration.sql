/*
  Warnings:

  - You are about to drop the column `createdAt` on the `CalendarEvent` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `CalendarEvent` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "CalendarEvent_lawyerId_idx";

-- DropIndex
DROP INDEX "CalendarEvent_userId_idx";

-- AlterTable
ALTER TABLE "CalendarEvent" DROP COLUMN "createdAt",
DROP COLUMN "updatedAt",
ADD COLUMN     "taskId" INTEGER;

-- AddForeignKey
ALTER TABLE "CalendarEvent" ADD CONSTRAINT "CalendarEvent_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("taskId") ON DELETE CASCADE ON UPDATE CASCADE;
