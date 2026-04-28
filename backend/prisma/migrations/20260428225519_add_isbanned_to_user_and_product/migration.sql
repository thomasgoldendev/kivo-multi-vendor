-- AlterTable
ALTER TABLE `Product` ADD COLUMN `isBanned` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `User` ADD COLUMN `isBanned` BOOLEAN NOT NULL DEFAULT false;
