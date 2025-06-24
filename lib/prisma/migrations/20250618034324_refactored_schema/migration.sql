/*
  Warnings:

  - You are about to drop the column `candidateId` on the `Interview` table. All the data in the column will be lost.
  - You are about to drop the column `hrId` on the `Interview` table. All the data in the column will be lost.
  - Added the required column `userId` to the `Interview` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Interview" DROP CONSTRAINT "Interview_candidateId_fkey";

-- DropForeignKey
ALTER TABLE "Interview" DROP CONSTRAINT "Interview_hrId_fkey";

-- AlterTable
ALTER TABLE "Interview" DROP COLUMN "candidateId",
DROP COLUMN "hrId",
ADD COLUMN     "userId" TEXT NOT NULL;

-- AddForeignKey
ALTER TABLE "Interview" ADD CONSTRAINT "Interview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
