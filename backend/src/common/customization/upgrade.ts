import type {
  BannerConfig,
  ProductGridConfig,
  Section,
  StoreCustomization,
} from './customization.types';

/**
 * Migrate a stored customization to the current v2 shape.
 *
 * v1 was a fixed object with top-level `banner` and `productGrid`. v2 keeps the
 * page-level chrome singletons and moves the body into an ordered `sections`
 * array. The migration is deterministic and lossless: chrome is copied across,
 * and the v1 banner + product grid become the initial ordered sections (banner
 * first, then the product grid), preserving their current visual order.
 *
 * Mirrors frontend src/lib/customization/upgrade.ts.
 */
export function upgradeCustomization(raw: unknown): StoreCustomization {
  const v = (raw ?? {}) as Record<string, unknown>;

  // Already v2 — nothing to migrate.
  if (v.version === 2 && Array.isArray(v.sections)) {
    return v as unknown as StoreCustomization;
  }

  const sections: Section[] = [];

  if (v.banner) {
    const { enabled, ...config } = v.banner as BannerConfig & {
      enabled?: boolean;
    };
    sections.push({
      id: 'banner',
      type: 'banner',
      enabled: enabled ?? true,
      config,
    });
  }

  if (v.productGrid) {
    sections.push({
      id: 'productGrid',
      type: 'productGrid',
      enabled: true,
      config: v.productGrid as ProductGridConfig,
    });
  }

  return {
    version: 2,
    announcementBar: v.announcementBar as StoreCustomization['announcementBar'],
    theme: v.theme as StoreCustomization['theme'],
    header: v.header as StoreCustomization['header'],
    sidebar: v.sidebar as StoreCustomization['sidebar'],
    footer: v.footer as StoreCustomization['footer'],
    sections,
  };
}
