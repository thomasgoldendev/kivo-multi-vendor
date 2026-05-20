-- Backfill footer.background on existing customization JSON.
-- Default to "transparent" so visually unchanged after migration.

UPDATE `Store`
SET `customization` = JSON_SET(
  `customization`,
  '$.footer.background',
  'transparent'
)
WHERE JSON_EXTRACT(`customization`, '$.footer.background') IS NULL
  AND JSON_EXTRACT(`customization`, '$.footer') IS NOT NULL;
