-- AlterTable
ALTER TABLE "CalendarEvent" ADD COLUMN     "blocking" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "bookingNotes" TEXT,
ADD COLUMN     "externalUserEmail" TEXT,
ADD COLUMN     "externalUserId" TEXT,
ADD COLUMN     "externalUserName" TEXT;

-- CreateTable
CREATE TABLE "CalendarSettings" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "weekdayAvailability" JSONB NOT NULL,
    "bufferTime" INTEGER NOT NULL DEFAULT 15,
    "minimumNotice" INTEGER NOT NULL DEFAULT 1,
    "meetingDurations" JSONB NOT NULL DEFAULT '[15, 30, 45, 60]',
    "defaultDuration" INTEGER NOT NULL DEFAULT 30,
    "bookingLinkId" TEXT NOT NULL,
    "shareEnabled" BOOLEAN NOT NULL DEFAULT false,
    "meetingName" TEXT NOT NULL DEFAULT 'Meeting with me',
    "meetingDescription" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CalendarSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CalendarSettings_userId_key" ON "CalendarSettings"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "CalendarSettings_bookingLinkId_key" ON "CalendarSettings"("bookingLinkId");

-- AddForeignKey
ALTER TABLE "CalendarSettings" ADD CONSTRAINT "CalendarSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
