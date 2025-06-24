/*
  Warnings:

  - You are about to drop the column `userId` on the `Interview` table. All the data in the column will be lost.
  - You are about to drop the column `description` on the `User` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "Interview" DROP CONSTRAINT "Interview_userId_fkey";

-- AlterTable
ALTER TABLE "Interview" DROP COLUMN "userId",
ADD COLUMN     "candidateId" TEXT,
ADD COLUMN     "hrId" TEXT;

-- AlterTable
ALTER TABLE "User" DROP COLUMN "description";

-- AddForeignKey
ALTER TABLE "Interview" ADD CONSTRAINT "Interview_hrId_fkey" FOREIGN KEY ("hrId") REFERENCES "User"("clerkId") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Interview" ADD CONSTRAINT "Interview_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "User"("clerkId") ON DELETE SET NULL ON UPDATE CASCADE;
