/*
  Warnings:

  - Made the column `timelineItemNumber` on table `TimelineItem` required. This step will fail if there are existing NULL values in that column.
  - Changed the type of `timelineItemStatus` on the `TimelineItem` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE "TimelineItem" ALTER COLUMN "timelineItemNumber" SET NOT NULL,
DROP COLUMN "timelineItemStatus",
ADD COLUMN     "timelineItemStatus" TEXT NOT NULL;

-- DropEnum
DROP TYPE "TimelineItemStatus";
