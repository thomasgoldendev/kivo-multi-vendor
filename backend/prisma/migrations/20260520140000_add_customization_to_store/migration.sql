-- AlterTable: add customization JSON column with empty default
ALTER TABLE `Store`
  ADD COLUMN `customization` JSON NOT NULL DEFAULT (JSON_OBJECT());

-- Backfill: seed each existing store with the preset JSON matching its
-- current `template` field. The JSON literals below are the M1 snapshot of
-- `src/common/customization/presets.ts` and intentionally do not import code
-- (Prisma migrations are static SQL).

UPDATE `Store` SET `customization` = JSON_OBJECT(
  'version',     1,
  'theme',       JSON_OBJECT(
    'primaryColor', '#1E40AF',
    'radius',       'soft',
    'fontHeading',  'inter',
    'fontBody',     'inter'
  ),
  'header',      JSON_OBJECT(
    'showLogo',         TRUE,
    'logoSize',         'md',
    'sticky',           FALSE,
    'background',       'transparent',
    'showBreadcrumbs',  TRUE
  ),
  'banner',      JSON_OBJECT(
    'enabled',       TRUE,
    'imageUrl',      NULL,
    'overlay',       'none',
    'height',        'medium',
    'heading',       '',
    'headingFont',   'inter',
    'headingColor',  '#FFFFFF',
    'align',         'center'
  ),
  'sidebar',     JSON_OBJECT(
    'enabled',            TRUE,
    'width',              'medium',
    'background',         '#FFFFFF',
    'textColor',          '#111111',
    'filterMode',         'checkbox',
    'showCategoryCounts', TRUE,
    'showPriceRange',     TRUE
  ),
  'productGrid', JSON_OBJECT(
    'columns',            3,
    'cardStyle',          'shadow',
    'showVerifiedBadge',  TRUE,
    'aspectRatio',        '1:1'
  ),
  'footer',      JSON_OBJECT(
    'enabled',     TRUE,
    'contentMd',   '',
    'socialLinks', JSON_ARRAY()
  )
) WHERE `template` = 'DEFAULT';

UPDATE `Store` SET `customization` = JSON_OBJECT(
  'version',     1,
  'theme',       JSON_OBJECT(
    'primaryColor', '#111111',
    'radius',       'sharp',
    'fontHeading',  'inter',
    'fontBody',     'inter'
  ),
  'header',      JSON_OBJECT(
    'showLogo',         TRUE,
    'logoSize',         'sm',
    'sticky',           TRUE,
    'background',       '#FFFFFF',
    'showBreadcrumbs',  FALSE
  ),
  'banner',      JSON_OBJECT(
    'enabled',       FALSE,
    'imageUrl',      NULL,
    'overlay',       'none',
    'height',        'short',
    'heading',       '',
    'headingFont',   'inter',
    'headingColor',  '#111111',
    'align',         'left'
  ),
  'sidebar',     JSON_OBJECT(
    'enabled',            TRUE,
    'width',              'narrow',
    'background',         '#FFFFFF',
    'textColor',          '#111111',
    'filterMode',         'checkbox',
    'showCategoryCounts', FALSE,
    'showPriceRange',     TRUE
  ),
  'productGrid', JSON_OBJECT(
    'columns',            4,
    'cardStyle',          'flat',
    'showVerifiedBadge',  TRUE,
    'aspectRatio',        '1:1'
  ),
  'footer',      JSON_OBJECT(
    'enabled',     TRUE,
    'contentMd',   '',
    'socialLinks', JSON_ARRAY()
  )
) WHERE `template` = 'MINIMAL';

UPDATE `Store` SET `customization` = JSON_OBJECT(
  'version',     1,
  'theme',       JSON_OBJECT(
    'primaryColor', '#7C3AED',
    'radius',       'round',
    'fontHeading',  'space-grotesk',
    'fontBody',     'inter'
  ),
  'header',      JSON_OBJECT(
    'showLogo',         TRUE,
    'logoSize',         'lg',
    'sticky',           TRUE,
    'background',       'transparent',
    'showBreadcrumbs',  TRUE
  ),
  'banner',      JSON_OBJECT(
    'enabled',       TRUE,
    'imageUrl',      NULL,
    'overlay',       'dark',
    'height',        'tall',
    'heading',       '',
    'headingFont',   'space-grotesk',
    'headingColor',  '#FFFFFF',
    'align',         'center'
  ),
  'sidebar',     JSON_OBJECT(
    'enabled',            TRUE,
    'width',              'wide',
    'background',         '#FAFAFA',
    'textColor',          '#111111',
    'filterMode',         'pills',
    'showCategoryCounts', TRUE,
    'showPriceRange',     TRUE
  ),
  'productGrid', JSON_OBJECT(
    'columns',            3,
    'cardStyle',          'shadow',
    'showVerifiedBadge',  TRUE,
    'aspectRatio',        '4:5'
  ),
  'footer',      JSON_OBJECT(
    'enabled',     TRUE,
    'contentMd',   '',
    'socialLinks', JSON_ARRAY()
  )
) WHERE `template` = 'MODERN';

UPDATE `Store` SET `customization` = JSON_OBJECT(
  'version',     1,
  'theme',       JSON_OBJECT(
    'primaryColor', '#7F1D1D',
    'radius',       'soft',
    'fontHeading',  'playfair',
    'fontBody',     'lora'
  ),
  'header',      JSON_OBJECT(
    'showLogo',         TRUE,
    'logoSize',         'md',
    'sticky',           FALSE,
    'background',       '#FBF7F0',
    'showBreadcrumbs',  TRUE
  ),
  'banner',      JSON_OBJECT(
    'enabled',       TRUE,
    'imageUrl',      NULL,
    'overlay',       'light',
    'height',        'medium',
    'heading',       '',
    'headingFont',   'playfair',
    'headingColor',  '#111111',
    'align',         'center'
  ),
  'sidebar',     JSON_OBJECT(
    'enabled',            TRUE,
    'width',              'medium',
    'background',         '#FBF7F0',
    'textColor',          '#1F1F1F',
    'filterMode',         'radio',
    'showCategoryCounts', TRUE,
    'showPriceRange',     TRUE
  ),
  'productGrid', JSON_OBJECT(
    'columns',            3,
    'cardStyle',          'border',
    'showVerifiedBadge',  TRUE,
    'aspectRatio',        '4:5'
  ),
  'footer',      JSON_OBJECT(
    'enabled',     TRUE,
    'contentMd',   '',
    'socialLinks', JSON_ARRAY()
  )
) WHERE `template` = 'CLASSIC';
