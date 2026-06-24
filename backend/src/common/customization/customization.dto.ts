import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsHexColor,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { CUSTOMIZATION_VERSION } from './customization.types';
import type {
  AspectRatio,
  BannerHeight,
  BannerOverlay,
  CardStyle,
  FeaturedCardStyle,
  FeaturedLayout,
  FilterMode,
  FontFamily,
  GridColumns,
  HeroAnimation,
  HeroLayout,
  HeroOverlay,
  LogoSize,
  Radius,
  RichTextColumns,
  SectionType,
  SidebarWidth,
  SocialPlatform,
  TextAlign,
} from './customization.types';

/**
 * Hex color OR the literal "transparent". Used by header background.
 */
const HEX_OR_TRANSPARENT = /^(#[0-9A-Fa-f]{3,8}|transparent)$/;

const FONTS: FontFamily[] = [
  'inter',
  'playfair',
  'lora',
  'space-grotesk',
  'system',
];

export class ThemeConfigDto {
  @IsHexColor()
  primaryColor!: string;

  @IsIn(['sharp', 'soft', 'round'] as Radius[])
  radius!: Radius;

  @IsIn(FONTS)
  fontHeading!: FontFamily;

  @IsIn(FONTS)
  fontBody!: FontFamily;
}

export class HeaderConfigDto {
  @IsBoolean()
  showLogo!: boolean;

  @IsIn(['sm', 'md', 'lg'] as LogoSize[])
  logoSize!: LogoSize;

  @IsBoolean()
  sticky!: boolean;

  @Matches(HEX_OR_TRANSPARENT, {
    message: 'background must be a hex color or "transparent"',
  })
  background!: string;

  @IsBoolean()
  showBreadcrumbs!: boolean;
}

export class BannerConfigDto {
  // `enabled` moved to the Section wrapper in v2.
  @IsOptional()
  @IsString()
  @MaxLength(500)
  imageUrl!: string | null;

  @IsIn(['none', 'dark', 'light'] as BannerOverlay[])
  overlay!: BannerOverlay;

  @IsIn(['short', 'medium', 'tall'] as BannerHeight[])
  height!: BannerHeight;

  @IsString()
  @MaxLength(120)
  heading!: string;

  @IsIn(FONTS)
  headingFont!: FontFamily;

  @IsHexColor()
  headingColor!: string;

  @IsIn(['left', 'center', 'right'] as TextAlign[])
  align!: TextAlign;
}

export class SidebarConfigDto {
  @IsBoolean()
  enabled!: boolean;

  @IsIn(['narrow', 'medium', 'wide'] as SidebarWidth[])
  width!: SidebarWidth;

  @IsHexColor()
  background!: string;

  @IsHexColor()
  innerBackground!: string;

  @IsHexColor()
  textColor!: string;

  @IsIn(['checkbox', 'radio', 'pills'] as FilterMode[])
  filterMode!: FilterMode;

  @IsBoolean()
  showCategoryCounts!: boolean;

  @IsBoolean()
  showPriceRange!: boolean;
}

export class ProductGridConfigDto {
  @Matches(HEX_OR_TRANSPARENT, {
    message: 'background must be a hex color or "transparent"',
  })
  background!: string;

  @IsInt()
  @IsIn([2, 3, 4] as GridColumns[])
  columns!: GridColumns;

  @IsIn(['flat', 'shadow', 'border'] as CardStyle[])
  cardStyle!: CardStyle;

  @IsIn(['1:1', '4:5', '16:9'] as AspectRatio[])
  aspectRatio!: AspectRatio;
}

export class SocialLinkDto {
  @IsIn([
    'instagram',
    'facebook',
    'tiktok',
    'twitter',
    'website',
  ] as SocialPlatform[])
  platform!: SocialPlatform;

  @IsUrl({ require_protocol: true })
  @MaxLength(500)
  url!: string;
}

export class FooterConfigDto {
  @IsBoolean()
  enabled!: boolean;

  @Matches(HEX_OR_TRANSPARENT, {
    message: 'background must be a hex color or "transparent"',
  })
  background!: string;

  @IsString()
  @MaxLength(2000)
  contentMd!: string;

  @IsArray()
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => SocialLinkDto)
  socialLinks!: SocialLinkDto[];
}

export class AnnouncementBarConfigDto {
  @IsBoolean()
  enabled!: boolean;

  @IsString()
  @MaxLength(160)
  text!: string;

  @IsHexColor()
  background!: string;

  @IsHexColor()
  textColor!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  link!: string | null;
}

export class HeroConfigDto {
  @IsString()
  @MaxLength(120)
  heading!: string;

  @IsString()
  @MaxLength(240)
  subheading!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  imageUrl!: string | null;

  @IsString()
  @MaxLength(60)
  ctaLabel!: string;

  @IsString()
  @MaxLength(300)
  ctaHref!: string;

  @IsIn(['centered', 'split', 'full-bleed'] as HeroLayout[])
  layout!: HeroLayout;

  @IsIn(['none', 'dark', 'light', 'gradient'] as HeroOverlay[])
  overlay!: HeroOverlay;

  @IsIn(FONTS)
  headingFont!: FontFamily;

  @IsHexColor()
  headingColor!: string;

  @IsIn(['none', 'fade', 'rise'] as HeroAnimation[])
  animation!: HeroAnimation;
}

export class FeaturedProductsConfigDto {
  @IsString()
  @MaxLength(80)
  heading!: string;

  @IsArray()
  @ArrayMaxSize(12)
  @IsInt({ each: true })
  productIds!: number[];

  @IsIn(['grid', 'spotlight', 'carousel'] as FeaturedLayout[])
  layout!: FeaturedLayout;

  @IsIn(['basic', 'elevated', 'outline'] as FeaturedCardStyle[])
  cardStyle!: FeaturedCardStyle;

  @IsBoolean()
  accentBadge!: boolean;

  @IsString()
  @MaxLength(40)
  badgeLabel!: string;
}

export class RichTextConfigDto {
  @IsString()
  @MaxLength(5000)
  contentMd!: string;

  @IsIn(FONTS)
  font!: FontFamily;

  @IsHexColor()
  textColor!: string;

  @IsIn(['left', 'center', 'right'] as TextAlign[])
  align!: TextAlign;

  @IsBoolean()
  dropCap!: boolean;

  @IsInt()
  @IsIn([1, 2] as RichTextColumns[])
  columns!: RichTextColumns;
}

// ── Sections (v2) ──────────────────────────────────────────────────────────

class SectionDto {
  @IsString()
  @MaxLength(64)
  id!: string;

  @IsBoolean()
  enabled!: boolean;

  @IsIn([
    'banner',
    'productGrid',
    'hero',
    'featuredProducts',
    'richText',
  ] as SectionType[])
  type!: SectionType;
}

class BannerSectionDto extends SectionDto {
  declare type: 'banner';

  @ValidateNested()
  @Type(() => BannerConfigDto)
  config!: BannerConfigDto;
}

class ProductGridSectionDto extends SectionDto {
  declare type: 'productGrid';

  @ValidateNested()
  @Type(() => ProductGridConfigDto)
  config!: ProductGridConfigDto;
}

class HeroSectionDto extends SectionDto {
  declare type: 'hero';

  @ValidateNested()
  @Type(() => HeroConfigDto)
  config!: HeroConfigDto;
}

class FeaturedProductsSectionDto extends SectionDto {
  declare type: 'featuredProducts';

  @ValidateNested()
  @Type(() => FeaturedProductsConfigDto)
  config!: FeaturedProductsConfigDto;
}

class RichTextSectionDto extends SectionDto {
  declare type: 'richText';

  @ValidateNested()
  @Type(() => RichTextConfigDto)
  config!: RichTextConfigDto;
}

export class StoreCustomizationDto {
  @IsInt()
  @IsIn([CUSTOMIZATION_VERSION])
  version!: typeof CUSTOMIZATION_VERSION;

  @ValidateNested()
  @Type(() => AnnouncementBarConfigDto)
  announcementBar!: AnnouncementBarConfigDto;

  @ValidateNested()
  @Type(() => ThemeConfigDto)
  theme!: ThemeConfigDto;

  @ValidateNested()
  @Type(() => HeaderConfigDto)
  header!: HeaderConfigDto;

  @ValidateNested()
  @Type(() => SidebarConfigDto)
  sidebar!: SidebarConfigDto;

  @ValidateNested()
  @Type(() => FooterConfigDto)
  footer!: FooterConfigDto;

  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => SectionDto, {
    discriminator: {
      property: 'type',
      subTypes: [
        { value: BannerSectionDto, name: 'banner' },
        { value: ProductGridSectionDto, name: 'productGrid' },
        { value: HeroSectionDto, name: 'hero' },
        { value: FeaturedProductsSectionDto, name: 'featuredProducts' },
        { value: RichTextSectionDto, name: 'richText' },
      ],
    },
    keepDiscriminatorProperty: true,
  })
  sections!: (
    | BannerSectionDto
    | ProductGridSectionDto
    | HeroSectionDto
    | FeaturedProductsSectionDto
    | RichTextSectionDto
  )[];
}
