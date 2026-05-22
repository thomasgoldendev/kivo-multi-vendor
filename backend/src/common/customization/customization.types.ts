export const CUSTOMIZATION_VERSION = 1;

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
  enabled: boolean;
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

export interface StoreCustomization {
  version: typeof CUSTOMIZATION_VERSION;
  announcementBar: AnnouncementBarConfig;
  theme: ThemeConfig;
  header: HeaderConfig;
  banner: BannerConfig;
  sidebar: SidebarConfig;
  productGrid: ProductGridConfig;
  footer: FooterConfig;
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
