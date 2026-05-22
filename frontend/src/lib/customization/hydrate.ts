import type { StoreCustomization } from "./types";
import { PRESETS } from "./presets";

/**
 * Fill in any missing fields from a partial / legacy customization JSON
 * using DEFAULT as the baseline.
 *
 * Needed because:
 *  - Existing stores in the DB may predate later migrations and miss fields.
 *  - The backend DTO is strict — saving a partial blob would 400.
 *
 * We deliberately don't deep-merge nested objects beyond two levels because
 * the schema is shallow (one level of named sections under the root).
 */
export function hydrateCustomization(
  raw: unknown,
): StoreCustomization {
  const partial = (raw ?? {}) as Partial<StoreCustomization>;
  const defaults = PRESETS.DEFAULT as unknown as StoreCustomization;

  return {
    version: defaults.version,
    announcementBar: { ...defaults.announcementBar, ...(partial.announcementBar ?? {}) },
    theme: { ...defaults.theme, ...(partial.theme ?? {}) },
    header: { ...defaults.header, ...(partial.header ?? {}) },
    banner: { ...defaults.banner, ...(partial.banner ?? {}) },
    sidebar: { ...defaults.sidebar, ...(partial.sidebar ?? {}) },
    productGrid: (() => {
      // Destructure out any fields that have been removed from the schema so
      // they are not sent back to the backend (forbidNonWhitelisted: true).
      const { showVerifiedBadge: _removed, ...rest } =
        (partial.productGrid ?? {}) as Record<string, unknown>;
      return { ...defaults.productGrid, ...rest };
    })(),
    footer: { ...defaults.footer, ...(partial.footer ?? {}) },
  };
}
