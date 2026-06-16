-- AlterTable
ALTER TABLE `Order` ADD COLUMN `paymentStatus` ENUM('UNPAID', 'PAID', 'FAILED', 'REFUNDED') NOT NULL DEFAULT 'UNPAID',
    ADD COLUMN `stripePaymentIntentId` VARCHAR(191) NULL,
    ADD COLUMN `paidAt` DATETIME(3) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `Order_stripePaymentIntentId_key` ON `Order`(`stripePaymentIntentId`);
