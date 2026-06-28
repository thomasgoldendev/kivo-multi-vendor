-- AlterTable
ALTER TABLE `Product` ADD COLUMN `saleDiscountPercent` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `saleEnabled` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `saleEndsAt` DATETIME(3) NULL;
