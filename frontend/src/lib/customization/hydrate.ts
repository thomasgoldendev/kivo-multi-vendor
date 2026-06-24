import type { StoreCustomization } from "./types";
import { PRESETS } from "./presets";
import { upgradeCustomization } from "./upgrade";

/**
 * Normalise a stored / legacy customization JSON into a complete, current-shape
 * customization. First migrates to the v2 shape (see `upgradeCustomization`),
 * then fills any missing chrome fields from DEFAULT so a partial blob never
 * trips the strict backend DTO. Falls back to the default sections when the
 * stored blob has none.
 */
export function hydrateCustomization(raw: unknown): StoreCustomization {
  const upgraded = upgradeCustomization(raw);
  const defaults = PRESETS.DEFAULT;

  return {
    version: defaults.version,
    announcementBar: { ...defaults.announcementBar, ...upgraded.announcementBar },
    theme: { ...defaults.theme, ...upgraded.theme },
    header: { ...defaults.header, ...upgraded.header },
    sidebar: { ...defaults.sidebar, ...upgraded.sidebar },
    footer: { ...defaults.footer, ...upgraded.footer },
    sections: upgraded.sections.length > 0 ? upgraded.sections : defaults.sections,
  };
}
