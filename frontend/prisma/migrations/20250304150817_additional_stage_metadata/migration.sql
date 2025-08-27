/*
  Warnings:

  - Added the required column `stageName` to the `TimelineItem` table without a default value. This is not possible if the table is not empty.
  - Changed the type of `timelineItemStatus` on the `TimelineItem` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "TimelineItemStatus" AS ENUM ('COMPLETED', 'CURRENT', 'UPCOMING');

-- AlterTable
ALTER TABLE "TimelineItem" ADD COLUMN     "completedDate" TIMESTAMP(3),
ADD COLUMN     "stageDescription" TEXT,
ADD COLUMN     "stageName" TEXT NOT NULL,
DROP COLUMN "timelineItemStatus",
ADD COLUMN     "timelineItemStatus" "TimelineItemStatus" NOT NULL;
