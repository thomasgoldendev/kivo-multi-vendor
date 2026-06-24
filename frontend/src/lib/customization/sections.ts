import type {
  BannerConfig,
  FeaturedProductsConfig,
  HeroConfig,
  ProductGridConfig,
  RichTextConfig,
  Section,
  SectionType,
  StoreCustomization,
} from "./types";
import { PRESETS } from "./presets";

/**
 * Find the first section of a given type in a customization. Section types are
 * a closed union, so the result is narrowed to the matching section variant.
 */
export function findSection<T extends SectionType>(
  c: StoreCustomization | null | undefined,
  type: T,
): Extract<Section, { type: T }> | undefined {
  return c?.sections.find(
    (s): s is Extract<Section, { type: T }> => s.type === type,
  );
}

/** Free-tier default for a freshly added Hero section. */
export const DEFAULT_HERO_CONFIG: HeroConfig = {
  heading: "Welcome",
  subheading: "",
  imageUrl: null,
  ctaLabel: "Shop now",
  ctaHref: "#products",
  layout: "centered",
  overlay: "none",
  headingFont: "inter",
  headingColor: "#111111",
  animation: "none",
};

/** Free-tier default for a freshly added Featured products section. */
export const DEFAULT_FEATURED_PRODUCTS_CONFIG: FeaturedProductsConfig = {
  heading: "Featured products",
  productIds: [],
  layout: "grid",
  cardStyle: "basic",
  accentBadge: false,
  badgeLabel: "Featured",
};

/** Free-tier default for a freshly added Rich text section. */
export const DEFAULT_RICH_TEXT_CONFIG: RichTextConfig = {
  contentMd: "## About us\n\nTell your story here.",
  font: "inter",
  textColor: "#111111",
  align: "left",
  dropCap: false,
  columns: 1,
};

/** Build a new section of the given type with default config and a fresh id. */
export function createSection(type: SectionType): Section {
  const id = crypto.randomUUID();
  switch (type) {
    case "hero":
      return { id, type, enabled: true, config: { ...DEFAULT_HERO_CONFIG } };
    case "featuredProducts":
      return {
        id,
        type,
        enabled: true,
        config: { ...DEFAULT_FEATURED_PRODUCTS_CONFIG },
      };
    case "richText":
      return {
        id,
        type,
        enabled: true,
        config: { ...DEFAULT_RICH_TEXT_CONFIG },
      };
    case "banner": {
      const def = findSection(PRESETS.DEFAULT, "banner");
      return {
        id,
        type,
        enabled: true,
        config: { ...(def?.config as BannerConfig) },
      };
    }
    case "productGrid": {
      const def = findSection(PRESETS.DEFAULT, "productGrid");
      return {
        id,
        type,
        enabled: true,
        config: { ...(def?.config as ProductGridConfig) },
      };
    }
  }
}
