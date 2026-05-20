-- AlterTable: add slug as nullable so we can backfill before enforcing NOT NULL
ALTER TABLE `Store` ADD COLUMN `slug` VARCHAR(191) NULL;

-- Backfill existing rows: slugify(name) suffixed with the id to guarantee uniqueness
UPDATE `Store`
SET `slug` = CONCAT(
  LOWER(
    REGEXP_REPLACE(
      REGEXP_REPLACE(
        REGEXP_REPLACE(`name`, '[^A-Za-z0-9 -]', ''),
        ' +', '-'
      ),
      '-+', '-'
    )
  ),
  '-', `id`
)
WHERE `slug` IS NULL;

-- Tighten constraints now that every row has a value
ALTER TABLE `Store` MODIFY COLUMN `slug` VARCHAR(191) NOT NULL;
CREATE UNIQUE INDEX `Store_slug_key` ON `Store`(`slug`);
