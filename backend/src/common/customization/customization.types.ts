export const CUSTOMIZATION_VERSION = 2;

export type LogoSize = 'sm' | 'md' | 'lg';
export type Radius = 'sharp' | 'soft' | 'round';
export type FontFamily =
  | 'inter'
  | 'playfair'
  | 'lora'
  | 'space-grotesk'
  | 'system';
export type BannerOverlay = 'none' | 'dark' | 'light';
export type BannerHeight = 'short' | 'medium' | 'tall';
export type TextAlign = 'left' | 'center' | 'right';
export type SidebarWidth = 'narrow' | 'medium' | 'wide';
export type FilterMode = 'checkbox' | 'radio' | 'pills';
export type GridColumns = 2 | 3 | 4;
export type CardStyle = 'flat' | 'shadow' | 'border';
export type AspectRatio = '1:1' | '4:5' | '16:9';
export type SocialPlatform =
  | 'instagram'
  | 'facebook'
  | 'tiktok'
  | 'twitter'
  | 'website';

export interface ThemeConfig {
  primaryColor: string; // hex
  radius: Radius;
  fontHeading: FontFamily;
  fontBody: FontFamily;
}

export interface HeaderConfig {
  showLogo: boolean;
  logoSize: LogoSize;
  sticky: boolean;
  background: string; // hex or "transparent"
  showBreadcrumbs: boolean;
}

export interface BannerConfig {
  // `enabled` moved to the Section wrapper in v2 (unified show/hide).
  imageUrl: string | null;
  overlay: BannerOverlay;
  height: BannerHeight;
  heading: string;
  headingFont: FontFamily;
  headingColor: string;
  align: TextAlign;
}

export interface SidebarConfig {
  enabled: boolean;
  width: SidebarWidth;
  /** Outer rail color */
  background: string;
  /** Inner panel color — the area immediately around the filter controls */
  innerBackground: string;
  textColor: string;
  filterMode: FilterMode;
  showCategoryCounts: boolean;
  showPriceRange: boolean;
}

export interface ProductGridConfig {
  /** Hex color OR the literal "transparent" — sits behind the product cards */
  background: string;
  columns: GridColumns;
  cardStyle: CardStyle;
  aspectRatio: AspectRatio;
}

export type HeroLayout = 'centered' | 'split' | 'full-bleed';
export type HeroOverlay = 'none' | 'dark' | 'light' | 'gradient';
export type HeroAnimation = 'none' | 'fade' | 'rise';

export interface HeroConfig {
  heading: string;
  subheading: string;
  imageUrl: string | null;
  ctaLabel: string;
  ctaHref: string;
  layout: HeroLayout;
  overlay: HeroOverlay;
  headingFont: FontFamily;
  headingColor: string;
  animation: HeroAnimation;
}

export type FeaturedLayout = 'grid' | 'spotlight' | 'carousel';
export type FeaturedCardStyle = 'basic' | 'elevated' | 'outline';

export interface FeaturedProductsConfig {
  heading: string;
  /** Ordered ids of the hand-picked products to spotlight. */
  productIds: number[];
  layout: FeaturedLayout;
  cardStyle: FeaturedCardStyle;
  /** Show an accent badge (e.g. "Featured") on each card — premium only. */
  accentBadge: boolean;
  badgeLabel: string;
}

export type RichTextColumns = 1 | 2;

export interface RichTextConfig {
  /** Markdown source; rendered through a sanitizer on the storefront. */
  contentMd: string;
  font: FontFamily;
  textColor: string;
  align: TextAlign;
  /** Decorative drop-cap on the first letter — premium only. */
  dropCap: boolean;
  /** Multi-column flow — premium only. */
  columns: RichTextColumns;
}

export interface SocialLink {
  platform: SocialPlatform;
  url: string;
}

export interface FooterConfig {
  enabled: boolean;
  /** Hex color OR the literal "transparent" */
  background: string;
  contentMd: string; // markdown, sanitised before render
  socialLinks: SocialLink[];
}

export interface AnnouncementBarConfig {
  enabled: boolean;
  text: string;
  background: string;
  textColor: string;
  link: string | null;
}

// ── Sections (v2) ──────────────────────────────────────────────────────────
// The page body is an ordered, reorderable list of sections drawn from a
// closed catalog. `banner` and `productGrid` are the v1 carry-overs; new
// section types are added in later slices.

export type SectionType =
  | 'banner'
  | 'productGrid'
  | 'hero'
  | 'featuredProducts'
  | 'richText';

interface SectionBase {
  /** Stable identity for list keys, reordering, and diff-based gating. */
  id: string;
  enabled: boolean;
}

export interface BannerSection extends SectionBase {
  type: 'banner';
  config: BannerConfig;
}

export interface ProductGridSection extends SectionBase {
  type: 'productGrid';
  config: ProductGridConfig;
}

export interface HeroSection extends SectionBase {
  type: 'hero';
  config: HeroConfig;
}

export interface FeaturedProductsSection extends SectionBase {
  type: 'featuredProducts';
  config: FeaturedProductsConfig;
}

export interface RichTextSection extends SectionBase {
  type: 'richText';
  config: RichTextConfig;
}

export type Section =
  | BannerSection
  | ProductGridSection
  | HeroSection
  | FeaturedProductsSection
  | RichTextSection;

export interface StoreCustomization {
  version: typeof CUSTOMIZATION_VERSION;
  // Page-level chrome singletons.
  announcementBar: AnnouncementBarConfig;
  theme: ThemeConfig;
  header: HeaderConfig;
  sidebar: SidebarConfig;
  footer: FooterConfig;
  // Ordered, reorderable content sections.
  sections: Section[];
}

/**
 * Fields whose change should re-trigger AI verification (M5 — smart diff).
 * Visual-only fields (colors, radius, fonts) are deliberately excluded.
 */
export const AI_VERIFIABLE_PATHS = [
  'banner.imageUrl',
  'banner.heading',
  'footer.contentMd',
  'footer.socialLinks',
] as const;
