/*
  Warnings:

  - A unique constraint covering the columns `[userId]` on the table `Extra` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'extra';

-- AlterTable
ALTER TABLE "Extra" ADD COLUMN     "consentementAt" TIMESTAMP(3),
ADD COLUMN     "dateNaissance" TIMESTAMP(3),
ADD COLUMN     "emailVerifieAt" TIMESTAMP(3),
ADD COLUMN     "statut" TEXT NOT NULL DEFAULT 'actif',
ADD COLUMN     "userId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Extra_userId_key" ON "Extra"("userId");

-- AddForeignKey
ALTER TABLE "Extra" ADD CONSTRAINT "Extra_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
