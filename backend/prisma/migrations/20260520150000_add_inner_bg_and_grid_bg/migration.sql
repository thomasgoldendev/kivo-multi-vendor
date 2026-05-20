-- Backfill the new customization fields on existing rows.
-- sidebar.innerBackground: defaults to the same hex as sidebar.background
--   (so visually the page is unchanged after migration).
-- productGrid.background: defaults to "transparent".

UPDATE `Store`
SET `customization` = JSON_SET(
  `customization`,
  '$.sidebar.innerBackground',
  JSON_UNQUOTE(JSON_EXTRACT(`customization`, '$.sidebar.background'))
)
WHERE JSON_EXTRACT(`customization`, '$.sidebar.innerBackground') IS NULL
  AND JSON_EXTRACT(`customization`, '$.sidebar.background') IS NOT NULL;

UPDATE `Store`
SET `customization` = JSON_SET(
  `customization`,
  '$.productGrid.background',
  'transparent'
)
WHERE JSON_EXTRACT(`customization`, '$.productGrid.background') IS NULL
  AND JSON_EXTRACT(`customization`, '$.productGrid') IS NOT NULL;
