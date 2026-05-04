-- AlterTable
ALTER TABLE `Product` ADD COLUMN `aiReviewNote` VARCHAR(191) NULL,
    ADD COLUMN `aiReviewed` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `Store` ADD COLUMN `aiReviewNote` VARCHAR(191) NULL,
    ADD COLUMN `aiReviewed` BOOLEAN NOT NULL DEFAULT false;
