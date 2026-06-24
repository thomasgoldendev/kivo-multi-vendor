import {
  clampToFreeTier,
  findViolation,
  FREE_FONTS,
  FREE_PALETTE,
} from './limits';
import { upgradeCustomization } from './upgrade';
import type {
  BannerSection,
  FeaturedProductsSection,
  HeroSection,
  ProductGridSection,
  RichTextSection,
  StoreCustomization,
} from './customization.types';

/** A representative v1 customization, upgraded to a v2 base for each test. */
const v1Literal = () => ({
  version: 1,
  announcementBar: {
    enabled: false,
    text: '',
    background: '#111111',
    textColor: '#ffffff',
    link: null,
  },
  theme: {
    primaryColor: FREE_PALETTE[0],
    radius: 'soft',
    fontHeading: 'inter',
    fontBody: 'inter',
  },
  header: {
    showLogo: true,
    logoSize: 'md',
    sticky: false,
    background: 'transparent',
    showBreadcrumbs: true,
  },
  banner: {
    enabled: true,
    imageUrl: null,
    overlay: 'none',
    height: 'medium',
    heading: 'Welcome',
    headingFont: 'inter',
    headingColor: '#ffffff',
    align: 'center',
  },
  sidebar: {
    enabled: true,
    width: 'medium',
    background: '#ffffff',
    innerBackground: '#ffffff',
    textColor: '#111111',
    filterMode: 'checkbox',
    showCategoryCounts: true,
    showPriceRange: true,
  },
  productGrid: {
    background: 'transparent',
    columns: 3,
    cardStyle: 'flat',
    aspectRatio: '1:1',
  },
  footer: {
    enabled: true,
    background: 'transparent',
    contentMd: '',
    socialLinks: [],
  },
});

const base = (): StoreCustomization =>
  JSON.parse(
    JSON.stringify(upgradeCustomization(v1Literal())),
  ) as StoreCustomization;

const banner = (c: StoreCustomization): BannerSection =>
  c.sections.find((s) => s.type === 'banner') as BannerSection;
const grid = (c: StoreCustomization): ProductGridSection =>
  c.sections.find((s) => s.type === 'productGrid') as ProductGridSection;

const withHero = (c: StoreCustomization): StoreCustomization => {
  c.sections.push({
    id: 'hero-1',
    type: 'hero',
    enabled: true,
    config: {
      heading: '',
      subheading: '',
      imageUrl: null,
      ctaLabel: '',
      ctaHref: '',
      layout: 'centered',
      overlay: 'none',
      headingFont: 'inter',
      headingColor: FREE_PALETTE[0],
      animation: 'none',
    },
  });
  return c;
};
const hero = (c: StoreCustomization): HeroSection =>
  c.sections.find((s) => s.type === 'hero') as HeroSection;

const withFeatured = (c: StoreCustomization): StoreCustomization => {
  c.sections.push({
    id: 'featured-1',
    type: 'featuredProducts',
    enabled: true,
    config: {
      heading: 'Featured products',
      productIds: [],
      layout: 'grid',
      cardStyle: 'basic',
      accentBadge: false,
      badgeLabel: 'Featured',
    },
  });
  return c;
};
const featured = (c: StoreCustomization): FeaturedProductsSection =>
  c.sections.find(
    (s) => s.type === 'featuredProducts',
  ) as FeaturedProductsSection;

const richTextSection = (id: string): RichTextSection => ({
  id,
  type: 'richText',
  enabled: true,
  config: {
    contentMd: 'Hello',
    font: 'inter',
    textColor: FREE_PALETTE[1],
    align: 'left',
    dropCap: false,
    columns: 1,
  },
});
const richTextById = (c: StoreCustomization, id: string): RichTextSection =>
  c.sections.find((s) => s.id === id) as RichTextSection;

describe('findViolation (premium gating, v2 sections)', () => {
  it('returns null when nothing changed', () => {
    expect(findViolation(base(), base())).toBeNull();
  });

  // ── Chrome (page-level) constraints ──────────────────────────────────────
  it('allows switching primaryColor to another free-palette value', () => {
    const next = base();
    next.theme.primaryColor = FREE_PALETTE[2];
    expect(findViolation(base(), next)).toBeNull();
  });

  it('rejects a primaryColor outside the free palette', () => {
    const next = base();
    next.theme.primaryColor = '#123456';
    const v = findViolation(base(), next);
    expect(v?.path).toBe('theme.primaryColor');
  });

  it('rejects a font outside the free font allowlist', () => {
    const next = base();
    next.theme.fontHeading = 'playfair';
    expect(findViolation(base(), next)?.path).toBe('theme.fontHeading');
  });

  it('rejects radius changes beyond "soft" for free accounts', () => {
    const next = base();
    next.theme.radius = 'round';
    expect(findViolation(base(), next)?.path).toBe('theme.radius');
  });

  it('rejects sidebar filterMode "pills" but allows "checkbox"', () => {
    const next = base();
    next.sidebar.filterMode = 'pills';
    expect(findViolation(base(), next)?.path).toBe('sidebar.filterMode');
  });

  // ── Section-scoped constraints ───────────────────────────────────────────
  it('rejects editing a premium-only banner field (heading)', () => {
    const next = base();
    banner(next).config.heading = 'New summer collection';
    const v = findViolation(base(), next);
    expect(v?.path).toBe('banner.heading');
    expect(v?.reason).toContain('premium accounts');
  });

  it('rejects a productGrid background set to a custom color', () => {
    const next = base();
    grid(next).config.background = '#FF0000';
    expect(findViolation(base(), next)?.path).toBe('productGrid.background');
  });

  it('rejects a productGrid aspectRatio outside the free 1:1', () => {
    const next = base();
    grid(next).config.aspectRatio = '4:5';
    expect(findViolation(base(), next)?.path).toBe('productGrid.aspectRatio');
  });

  it('preserves an existing premium banner value on downgrade (equal passes)', () => {
    const current = base();
    banner(current).config.heading = 'Holiday sale';
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    expect(findViolation(current, next)).toBeNull();
  });

  it('rejects changing a previously-premium banner field even back to empty', () => {
    const current = base();
    banner(current).config.heading = 'Holiday sale';
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    banner(next).config.heading = '';
    expect(findViolation(current, next)?.path).toBe('banner.heading');
  });

  // ── Free operations on the section array itself ──────────────────────────
  it('allows a free account to reorder sections', () => {
    const next = base();
    next.sections.reverse();
    expect(findViolation(base(), next)).toBeNull();
  });

  it('allows a free account to toggle a section on/off', () => {
    const next = base();
    next.sections[0].enabled = !next.sections[0].enabled;
    expect(findViolation(base(), next)).toBeNull();
  });

  // ── Hero section gating ──────────────────────────────────────────────────
  it('rejects a free account switching hero.layout to a premium variant', () => {
    const current = withHero(base());
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    hero(next).config.layout = 'split';
    expect(findViolation(current, next)?.path).toBe('hero.layout');
  });

  it('allows editing free hero fields (heading) with the centered layout', () => {
    const current = withHero(base());
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    hero(next).config.heading = 'Big summer sale';
    expect(findViolation(current, next)).toBeNull();
  });

  it('rejects a premium hero animation for free accounts', () => {
    const current = withHero(base());
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    hero(next).config.animation = 'fade';
    expect(findViolation(current, next)?.path).toBe('hero.animation');
  });

  it('preserves an existing premium hero layout on downgrade', () => {
    const current = withHero(base());
    hero(current).config.layout = 'full-bleed';
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    expect(findViolation(current, next)).toBeNull();
  });

  // ── Featured products section gating ─────────────────────────────────────
  it('lets a free account add a featuredProducts section with grid defaults', () => {
    const current = base();
    const next = withFeatured(base());
    expect(findViolation(current, next)).toBeNull();
  });

  it('lets a free account pick products and edit the heading', () => {
    const current = withFeatured(base());
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    featured(next).config.productIds = [1, 2, 3];
    featured(next).config.heading = 'Our picks';
    expect(findViolation(current, next)).toBeNull();
  });

  it('rejects a free account switching the layout to a premium variant', () => {
    const current = withFeatured(base());
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    featured(next).config.layout = 'spotlight';
    expect(findViolation(current, next)?.path).toBe('featuredProducts.layout');
  });

  it('rejects a free account using a premium card style', () => {
    const current = withFeatured(base());
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    featured(next).config.cardStyle = 'elevated';
    expect(findViolation(current, next)?.path).toBe(
      'featuredProducts.cardStyle',
    );
  });

  it('rejects a free account enabling the accent badge', () => {
    const current = withFeatured(base());
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    featured(next).config.accentBadge = true;
    expect(findViolation(current, next)?.path).toBe(
      'featuredProducts.accentBadge',
    );
  });

  it('preserves an existing premium carousel layout on downgrade', () => {
    const current = withFeatured(base());
    featured(current).config.layout = 'carousel';
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    expect(findViolation(current, next)).toBeNull();
  });

  // ── Rich text section gating (repeatable, per-instance by id) ────────────
  it('lets a free account add a richText section with default styling', () => {
    const current = base();
    const next = base();
    next.sections.push(richTextSection('rt-1'));
    expect(findViolation(current, next)).toBeNull();
  });

  it('lets a free account edit the markdown content and alignment', () => {
    const current = base();
    current.sections.push(richTextSection('rt-1'));
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    richTextById(next, 'rt-1').config.contentMd = '# New heading';
    richTextById(next, 'rt-1').config.align = 'center';
    expect(findViolation(current, next)).toBeNull();
  });

  it('rejects a premium font on a free richText section', () => {
    const current = base();
    current.sections.push(richTextSection('rt-1'));
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    richTextById(next, 'rt-1').config.font = 'playfair';
    expect(findViolation(current, next)?.path).toBe('richText.font');
  });

  it('rejects a custom text color outside the free palette', () => {
    const current = base();
    current.sections.push(richTextSection('rt-1'));
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    richTextById(next, 'rt-1').config.textColor = '#abcabc';
    expect(findViolation(current, next)?.path).toBe('richText.textColor');
  });

  it('rejects enabling the drop-cap on a free richText section', () => {
    const current = base();
    current.sections.push(richTextSection('rt-1'));
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    richTextById(next, 'rt-1').config.dropCap = true;
    expect(findViolation(current, next)?.path).toBe('richText.dropCap');
  });

  it('rejects a multi-column layout on a free richText section', () => {
    const current = base();
    current.sections.push(richTextSection('rt-1'));
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    richTextById(next, 'rt-1').config.columns = 2;
    expect(findViolation(current, next)?.path).toBe('richText.columns');
  });

  it('gates each richText instance independently by id (one premium, one free)', () => {
    // Two blocks; the first is a premium block carried over from before, the
    // second is free. Editing the free one stays allowed; the premium one is
    // preserved because its value is unchanged.
    const current = base();
    current.sections.push(richTextSection('rt-1'));
    current.sections.push(richTextSection('rt-2'));
    richTextById(current, 'rt-1').config.columns = 2; // premium-era value
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    richTextById(next, 'rt-2').config.contentMd = 'Edited free block';
    expect(findViolation(current, next)).toBeNull();
  });

  it('preserves an existing premium drop-cap on downgrade', () => {
    const current = base();
    current.sections.push(richTextSection('rt-1'));
    richTextById(current, 'rt-1').config.dropCap = true;
    const next = JSON.parse(JSON.stringify(current)) as StoreCustomization;
    expect(findViolation(current, next)).toBeNull();
  });
});

describe('clampToFreeTier', () => {
  // A premium-heavy design built on top of a clean free base.
  const premiumDesign = (): StoreCustomization => {
    const d = base();
    d.theme.primaryColor = '#abcdef'; // outside the free palette
    d.theme.fontHeading = 'playfair'; // premium font
    d.sidebar.textColor = '#654321'; // premium chrome (no allowed list)
    banner(d).config.heading = 'AI generated banner heading'; // premium banner field
    d.sections.push(
      {
        id: 'hero-x',
        type: 'hero',
        enabled: true,
        config: {
          heading: 'Big sale',
          subheading: '',
          imageUrl: null,
          ctaLabel: 'Shop',
          ctaHref: '#',
          layout: 'split', // premium
          overlay: 'gradient', // premium
          headingFont: 'lora', // premium
          headingColor: '#abcdef', // premium
          animation: 'fade', // premium
        },
      },
      {
        id: 'feat-x',
        type: 'featuredProducts',
        enabled: true,
        config: {
          heading: 'Picks',
          productIds: [1, 2],
          layout: 'carousel', // premium
          cardStyle: 'elevated', // premium
          accentBadge: true, // premium
          badgeLabel: 'Hot',
        },
      },
      {
        id: 'rt-x',
        type: 'richText',
        enabled: true,
        config: {
          contentMd: 'Hello world',
          font: 'lora', // premium
          textColor: '#abcdef', // premium
          align: 'center',
          dropCap: true, // premium
          columns: 2, // premium
        },
      },
    );
    return d;
  };

  it('produces a design that passes findViolation against the current (savable)', () => {
    const current = base();
    const clamped = clampToFreeTier(premiumDesign(), current);
    expect(findViolation(current, clamped)).toBeNull();
  });

  it('clamps premium section styling back to free-tier values', () => {
    const clamped = clampToFreeTier(premiumDesign(), base());
    const hero = clamped.sections.find((s) => s.type === 'hero');
    const feat = clamped.sections.find((s) => s.type === 'featuredProducts');
    const rt = clamped.sections.find((s) => s.type === 'richText');
    expect(hero?.type === 'hero' && hero.config.layout).toBe('centered');
    expect(hero?.type === 'hero' && hero.config.animation).toBe('none');
    expect(feat?.type === 'featuredProducts' && feat.config.layout).toBe(
      'grid',
    );
    expect(feat?.type === 'featuredProducts' && feat.config.accentBadge).toBe(
      false,
    );
    expect(rt?.type === 'richText' && rt.config.columns).toBe(1);
    expect(rt?.type === 'richText' && rt.config.dropCap).toBe(false);
    expect(rt?.type === 'richText' && FREE_FONTS.includes(rt.config.font)).toBe(
      true,
    );
  });

  it('keeps free content fields the AI chose (productIds, contentMd)', () => {
    const clamped = clampToFreeTier(premiumDesign(), base());
    const feat = clamped.sections.find((s) => s.type === 'featuredProducts');
    const rt = clamped.sections.find((s) => s.type === 'richText');
    expect(feat?.type === 'featuredProducts' && feat.config.productIds).toEqual(
      [1, 2],
    );
    expect(rt?.type === 'richText' && rt.config.contentMd).toBe('Hello world');
  });

  it('preserves the existing banner (a free account cannot restyle it)', () => {
    const current = base();
    const clamped = clampToFreeTier(premiumDesign(), current);
    const clampedBanner = clamped.sections.find((s) => s.type === 'banner');
    expect(
      clampedBanner?.type === 'banner' && clampedBanner.config.heading,
    ).toBe(banner(current).config.heading);
  });

  it('does not mutate the input design', () => {
    const design = premiumDesign();
    const snapshot = JSON.stringify(design);
    clampToFreeTier(design, base());
    expect(JSON.stringify(design)).toBe(snapshot);
  });
});
