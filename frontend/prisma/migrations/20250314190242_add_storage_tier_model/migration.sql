-- AlterTable
ALTER TABLE "user" ADD COLUMN     "storageTier" TEXT NOT NULL DEFAULT 'FREE';

-- CreateTable
CREATE TABLE "StorageTier" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "limitGB" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StorageTier_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StorageTier_name_key" ON "StorageTier"("name");
