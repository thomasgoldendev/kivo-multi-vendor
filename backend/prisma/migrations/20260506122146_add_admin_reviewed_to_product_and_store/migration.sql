/*
  Warnings:

  - You are about to drop the column `aiDecision` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `aiDecision` on the `Store` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `Product` DROP COLUMN `aiDecision`,
    ADD COLUMN `adminReviewed` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `Store` DROP COLUMN `aiDecision`,
    ADD COLUMN `adminReviewed` BOOLEAN NOT NULL DEFAULT false;
