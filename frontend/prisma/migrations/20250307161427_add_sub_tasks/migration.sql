-- AlterTable
ALTER TABLE "Task" ADD COLUMN     "parentTaskId" INTEGER,
ADD COLUMN     "taskOrder" INTEGER;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_parentTaskId_fkey" FOREIGN KEY ("parentTaskId") REFERENCES "Task"("taskId") ON DELETE CASCADE ON UPDATE CASCADE;
